/**
 * Integration Provider Types
 * These interfaces define the contract for all integration providers (Strava, Garmin, etc.)
 */

// ============================================
// Provider Configuration
// ============================================

export type IntegrationProviderId =
  | "strava"
  | "garmin"
  | "wahoo"
  | "polar"
  | "zwift";

export type ProviderCapability =
  | "activities"
  | "streams"
  | "athlete_profile"
  | "gear"
  | "routes"
  | "segments"
  | "webhooks";

export interface IntegrationProviderConfig {
  id: IntegrationProviderId;
  name: string;
  displayName: string;
  authType: "oauth2" | "api_key";
  capabilities: ProviderCapability[];

  // OAuth config
  authorizationUrl?: string;
  tokenUrl?: string;
  scopes?: string[];

  // Rate limiting
  rateLimit: {
    requestsPerMinute: number;
    requestsPerDay: number;
  };

  // Webhook support
  supportsWebhooks: boolean;
  webhookEvents?: string[];
}

// ============================================
// OAuth Types
// ============================================

export interface TokenResponse {
  accessToken: string;
  refreshToken?: string;
  expiresAt: Date;
  scope?: string;
  athleteId: string;
}

export interface FetchActivitiesOptions {
  before?: Date;
  after?: Date;
  page?: number;
  perPage?: number;
}

// ============================================
// Provider Data Types
// ============================================

export interface ProviderAthleteProfile {
  id: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  ftp?: number;
  weight?: number; // kg
}

export interface ProviderActivity {
  id: string;
  name: string;
  type: string;
  sportType?: string;
  startDate: Date;
  elapsedTime: number;
  movingTime?: number;
  distance?: number;
  hasStreams: boolean;
}

export interface ProviderActivityDetail extends ProviderActivity {
  description?: string;
  averageSpeed?: number;
  maxSpeed?: number;
  averageHeartrate?: number;
  maxHeartrate?: number;
  averagePower?: number;
  maxPower?: number;
  averageCadence?: number;
  totalElevationGain?: number;
  calories?: number;
  kilojoules?: number;
  startLatlng?: [number, number];
  endLatlng?: [number, number];
  deviceName?: string;
  gearId?: string;
  laps?: ProviderLap[];
}

export interface ProviderLap {
  lapIndex: number;
  startTime: number;
  elapsedTime: number;
  distance: number;
  averageSpeed?: number;
  averageHeartrate?: number;
  averagePower?: number;
}

export interface ProviderStreams {
  time?: number[];
  distance?: number[];
  latlng?: [number, number][];
  altitude?: number[];
  heartrate?: number[];
  cadence?: number[];
  watts?: number[];
  temp?: number[];
  moving?: boolean[];
  velocity_smooth?: number[];
  grade_smooth?: number[];
}

export type StreamType =
  | "time"
  | "distance"
  | "latlng"
  | "altitude"
  | "heartrate"
  | "cadence"
  | "watts"
  | "temp"
  | "moving"
  | "velocity_smooth"
  | "grade_smooth";

// ============================================
// Webhook Types
// ============================================

export interface WebhookEvent {
  provider: IntegrationProviderId;
  eventType:
    | "activity.create"
    | "activity.update"
    | "activity.delete"
    | "athlete.deauthorize";
  objectId: string;
  ownerId: string;
  aspectType?: "create" | "update" | "delete";
  updates?: Record<string, unknown>;
  eventTime: Date;
}

// ============================================
// Provider Interface
// ============================================

/**
 * Interface that all integration providers must implement.
 * This allows for consistent handling of different data sources.
 */
export interface IntegrationProvider {
  readonly config: IntegrationProviderConfig;

  // OAuth flow
  getAuthorizationUrl(state: string, redirectUri: string): string;
  exchangeCodeForTokens(code: string, redirectUri: string): Promise<TokenResponse>;
  refreshAccessToken(refreshToken: string): Promise<TokenResponse>;
  revokeAccess(accessToken: string): Promise<void>;

  // Data fetching
  getAthleteProfile(accessToken: string): Promise<ProviderAthleteProfile>;
  getActivities(
    accessToken: string,
    options: FetchActivitiesOptions
  ): Promise<ProviderActivity[]>;
  getActivityById(
    accessToken: string,
    activityId: string
  ): Promise<ProviderActivityDetail>;
  getActivityStreams(
    accessToken: string,
    activityId: string,
    types: StreamType[]
  ): Promise<ProviderStreams>;

  // Webhooks (optional)
  verifyWebhookSubscription?(challenge: string): string;
  parseWebhookPayload?(payload: unknown): WebhookEvent;
}
