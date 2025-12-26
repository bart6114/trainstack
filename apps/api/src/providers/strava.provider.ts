import type {
  IntegrationProvider,
  IntegrationProviderConfig,
  TokenResponse,
  FetchActivitiesOptions,
  ProviderActivity,
  ProviderActivityDetail,
  ProviderStreams,
  ProviderAthleteProfile,
  WebhookEvent,
  StreamType,
} from "@trainstack/types";
import { getEnv } from "../lib/env";

// Strava API response types
interface StravaAthlete {
  id: number;
  firstname: string;
  lastname: string;
  profile: string;
  ftp: number | null;
  weight: number | null;
}

interface StravaActivity {
  id: number;
  name: string;
  description: string | null;
  type: string;
  sport_type: string;
  start_date: string;
  elapsed_time: number;
  moving_time: number;
  distance: number;
  average_speed: number;
  max_speed: number;
  average_heartrate: number | null;
  max_heartrate: number | null;
  average_watts: number | null;
  max_watts: number | null;
  average_cadence: number | null;
  total_elevation_gain: number;
  calories: number;
  kilojoules: number | null;
  start_latlng: [number, number] | null;
  end_latlng: [number, number] | null;
  device_name: string | null;
  gear_id: string | null;
  laps?: StravaLap[];
}

interface StravaLap {
  start_index: number;
  elapsed_time: number;
  distance: number;
  average_speed?: number;
  average_heartrate?: number;
  average_watts?: number;
}

interface StravaStream {
  data: (number | null)[] | [number, number][];
}

const STRAVA_API_BASE = "https://www.strava.com/api/v3";
const STRAVA_OAUTH_BASE = "https://www.strava.com/oauth";

export class StravaProvider implements IntegrationProvider {
  readonly config: IntegrationProviderConfig = {
    id: "strava",
    name: "strava",
    displayName: "Strava",
    authType: "oauth2",
    capabilities: [
      "activities",
      "streams",
      "athlete_profile",
      "gear",
      "webhooks",
    ],
    authorizationUrl: `${STRAVA_OAUTH_BASE}/authorize`,
    tokenUrl: `${STRAVA_OAUTH_BASE}/token`,
    scopes: ["read", "activity:read_all", "profile:read_all"],
    rateLimit: {
      requestsPerMinute: 100,
      requestsPerDay: 1000,
    },
    supportsWebhooks: true,
    webhookEvents: [
      "activity.create",
      "activity.update",
      "activity.delete",
      "athlete.deauthorize",
    ],
  };

  getAuthorizationUrl(state: string, redirectUri: string): string {
    const env = getEnv();
    const params = new URLSearchParams({
      client_id: env.STRAVA_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: this.config.scopes!.join(","),
      state,
    });

    return `${this.config.authorizationUrl}?${params}`;
  }

  async exchangeCodeForTokens(
    code: string,
    _redirectUri: string
  ): Promise<TokenResponse> {
    const env = getEnv();
    const response = await fetch(this.config.tokenUrl!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: env.STRAVA_CLIENT_ID,
        client_secret: env.STRAVA_CLIENT_SECRET,
        code,
        grant_type: "authorization_code",
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token exchange failed: ${error}`);
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(data.expires_at * 1000),
      athleteId: String(data.athlete.id),
      scope: this.config.scopes!.join(","),
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
    const env = getEnv();
    const response = await fetch(this.config.tokenUrl!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: env.STRAVA_CLIENT_ID,
        client_secret: env.STRAVA_CLIENT_SECRET,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${error}`);
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(data.expires_at * 1000),
      athleteId: "", // Not returned on refresh
    };
  }

  async revokeAccess(accessToken: string): Promise<void> {
    await fetch(`${STRAVA_OAUTH_BASE}/deauthorize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  }

  async getAthleteProfile(accessToken: string): Promise<ProviderAthleteProfile> {
    const response = await this.fetch("/athlete", accessToken) as StravaAthlete;

    return {
      id: String(response.id),
      firstName: response.firstname,
      lastName: response.lastname,
      profileImageUrl: response.profile,
      ftp: response.ftp ?? undefined,
      weight: response.weight ?? undefined,
    };
  }

  async getActivities(
    accessToken: string,
    options: FetchActivitiesOptions
  ): Promise<ProviderActivity[]> {
    const params = new URLSearchParams();
    if (options.before)
      params.set("before", String(Math.floor(options.before.getTime() / 1000)));
    if (options.after)
      params.set("after", String(Math.floor(options.after.getTime() / 1000)));
    if (options.page) params.set("page", String(options.page));
    if (options.perPage) params.set("per_page", String(options.perPage));

    const activities = await this.fetch(
      `/athlete/activities?${params}`,
      accessToken
    ) as StravaActivity[];

    return activities.map((a) => ({
      id: String(a.id),
      name: a.name,
      type: this.mapActivityType(a.type),
      sportType: a.sport_type,
      startDate: new Date(a.start_date),
      elapsedTime: a.elapsed_time,
      movingTime: a.moving_time,
      distance: a.distance,
      hasStreams: true,
    }));
  }

  async getActivityById(
    accessToken: string,
    activityId: string
  ): Promise<ProviderActivityDetail> {
    const activity = await this.fetch(`/activities/${activityId}`, accessToken) as StravaActivity;

    return {
      id: String(activity.id),
      name: activity.name,
      description: activity.description ?? undefined,
      type: this.mapActivityType(activity.type),
      sportType: activity.sport_type,
      startDate: new Date(activity.start_date),
      elapsedTime: activity.elapsed_time,
      movingTime: activity.moving_time,
      distance: activity.distance,
      hasStreams: true,
      averageSpeed: activity.average_speed,
      maxSpeed: activity.max_speed,
      averageHeartrate: activity.average_heartrate ?? undefined,
      maxHeartrate: activity.max_heartrate ?? undefined,
      averagePower: activity.average_watts ?? undefined,
      maxPower: activity.max_watts ?? undefined,
      averageCadence: activity.average_cadence ?? undefined,
      totalElevationGain: activity.total_elevation_gain,
      calories: activity.calories,
      kilojoules: activity.kilojoules ?? undefined,
      startLatlng: activity.start_latlng ?? undefined,
      endLatlng: activity.end_latlng ?? undefined,
      deviceName: activity.device_name ?? undefined,
      gearId: activity.gear_id ?? undefined,
      laps: activity.laps?.map((l, i) => ({
        lapIndex: i,
        startTime: l.start_index,
        elapsedTime: l.elapsed_time,
        distance: l.distance,
        averageSpeed: l.average_speed,
        averageHeartrate: l.average_heartrate,
        averagePower: l.average_watts,
      })),
    };
  }

  async getActivityStreams(
    accessToken: string,
    activityId: string,
    types: StreamType[]
  ): Promise<ProviderStreams> {
    const streamKeys = types.join(",");
    const response = await this.fetch(
      `/activities/${activityId}/streams?keys=${streamKeys}&key_by_type=true`,
      accessToken
    ) as Record<string, StravaStream>;

    const streams: ProviderStreams = {};

    for (const type of types) {
      if (response[type]) {
        (streams as Record<string, unknown>)[type] = response[type].data;
      }
    }

    return streams;
  }

  verifyWebhookSubscription(challenge: string): string {
    return challenge;
  }

  parseWebhookPayload(payload: Record<string, unknown>): WebhookEvent {
    return {
      provider: "strava",
      eventType: this.mapWebhookEventType(
        payload.aspect_type as string,
        payload.object_type as string
      ),
      objectId: String(payload.object_id),
      ownerId: String(payload.owner_id),
      aspectType: payload.aspect_type as "create" | "update" | "delete",
      updates: payload.updates as Record<string, unknown> | undefined,
      eventTime: new Date((payload.event_time as number) * 1000),
    };
  }

  private async fetch(endpoint: string, accessToken: string): Promise<unknown> {
    const response = await fetch(`${STRAVA_API_BASE}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("TOKEN_EXPIRED");
      }
      const error = await response.text();
      throw new Error(`Strava API error: ${response.status} ${error}`);
    }

    return response.json();
  }

  private mapActivityType(stravaType: string): string {
    const typeMap: Record<string, string> = {
      Run: "run",
      Ride: "ride",
      Swim: "swim",
      Walk: "walk",
      Hike: "hike",
      VirtualRide: "virtual_ride",
      VirtualRun: "virtual_run",
      WeightTraining: "weight_training",
      Workout: "workout",
    };
    return typeMap[stravaType] || "other";
  }

  private mapWebhookEventType(
    aspectType: string,
    objectType: string
  ): WebhookEvent["eventType"] {
    if (objectType === "athlete" && aspectType === "update") {
      return "athlete.deauthorize";
    }
    return `activity.${aspectType}` as WebhookEvent["eventType"];
  }
}

export const stravaProvider = new StravaProvider();
