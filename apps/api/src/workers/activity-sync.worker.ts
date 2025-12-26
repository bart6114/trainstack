import { getBoss, JOBS } from "../lib/boss";
import { getDb, schema } from "../lib/db";
import { getProvider } from "../providers";
import { eq } from "drizzle-orm";
import type { IntegrationProviderId, StreamType } from "@trainstack/types";

interface SyncActivityJob {
  integrationId: number;
  userId: string;
  activityId: string;
  eventType: "create" | "update";
}

interface SyncInitialJob {
  integrationId: number;
  userId: string;
  provider: IntegrationProviderId;
}

interface SyncFullJob {
  integrationId: number;
  userId: string;
  provider: IntegrationProviderId;
}

const STREAM_TYPES: StreamType[] = [
  "time",
  "distance",
  "latlng",
  "altitude",
  "heartrate",
  "cadence",
  "watts",
  "velocity_smooth",
  "grade_smooth",
];

async function startWorkers() {
  const boss = await getBoss();
  const db = getDb();

  // Single activity sync (from webhook)
  await boss.work<SyncActivityJob>(
    JOBS.STRAVA_SYNC_ACTIVITY,
    { batchSize: 5 },
    async (jobs) => {
      for (const job of jobs) {
      const { integrationId, userId, activityId, eventType } = job.data;
      console.log(`Syncing activity ${activityId} (${eventType})`);

      // Get integration with tokens
      const integration = await db.query.integrations.findFirst({
        where: eq(schema.integrations.id, integrationId),
      });

      if (!integration || integration.status !== "active") {
        console.log(`Integration ${integrationId} not active, skipping`);
        return;
      }

      const provider = getProvider(integration.provider as IntegrationProviderId);
      if (!provider) {
        console.error(`Provider ${integration.provider} not found`);
        return;
      }

      try {
        // Check if token needs refresh
        let accessToken = integration.accessToken;
        if (
          integration.tokenExpiresAt &&
          integration.tokenExpiresAt < new Date()
        ) {
          if (!integration.refreshToken) {
            throw new Error("Token expired and no refresh token available");
          }
          const tokens = await provider.refreshAccessToken(
            integration.refreshToken
          );
          accessToken = tokens.accessToken;

          // Update tokens in database
          await db
            .update(schema.integrations)
            .set({
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              tokenExpiresAt: tokens.expiresAt,
              updatedAt: new Date(),
            })
            .where(eq(schema.integrations.id, integrationId));
        }

        // Fetch activity details
        const activity = await provider.getActivityById(accessToken, activityId);

        // Fetch streams
        const streams = await provider.getActivityStreams(
          accessToken,
          activityId,
          STREAM_TYPES
        );

        // Check if activity already exists
        const existing = await db.query.activities.findFirst({
          where: eq(schema.activities.externalId, activityId),
        });

        const activityData = {
          userId,
          integrationId,
          externalId: activityId,
          source: integration.provider as "strava",
          name: activity.name,
          description: activity.description,
          type: activity.type as "run" | "ride" | "swim" | "walk" | "hike" | "virtual_ride" | "virtual_run" | "weight_training" | "workout" | "other",
          sportType: activity.sportType,
          startTime: activity.startDate,
          elapsedTime: activity.elapsedTime,
          movingTime: activity.movingTime,
          distance: activity.distance,
          totalElevationGain: activity.totalElevationGain,
          averageSpeed: activity.averageSpeed,
          maxSpeed: activity.maxSpeed,
          averageHeartrate: activity.averageHeartrate,
          maxHeartrate: activity.maxHeartrate,
          averagePower: activity.averagePower,
          maxPower: activity.maxPower,
          averageCadence: activity.averageCadence,
          calories: activity.calories,
          kilojoules: activity.kilojoules,
          startLatlng: activity.startLatlng,
          endLatlng: activity.endLatlng,
          deviceName: activity.deviceName,
          gearId: activity.gearId,
          hasStreams: Object.keys(streams).length > 0,
          updatedAt: new Date(),
        };

        let dbActivityId: number;

        if (existing) {
          // Update existing
          await db
            .update(schema.activities)
            .set(activityData)
            .where(eq(schema.activities.id, existing.id));
          dbActivityId = existing.id;

          // Delete old streams
          await db
            .delete(schema.activityStreams)
            .where(eq(schema.activityStreams.activityId, existing.id));
        } else {
          // Insert new
          const [inserted] = await db
            .insert(schema.activities)
            .values(activityData)
            .returning({ id: schema.activities.id });
          dbActivityId = inserted!.id;
        }

        // Insert streams
        const streamInserts = Object.entries(streams)
          .filter(([, data]) => data && data.length > 0)
          .map(([type, data]) => ({
            activityId: dbActivityId,
            streamType: type as "time" | "distance" | "latlng" | "altitude" | "heartrate" | "cadence" | "watts" | "temp" | "moving" | "grade_smooth" | "velocity_smooth",
            data: data as (number | null)[] | [number, number][],
            originalSize: data?.length,
          }));

        if (streamInserts.length > 0) {
          await db.insert(schema.activityStreams).values(streamInserts);
        }

        // Update last sync time
        await db
          .update(schema.integrations)
          .set({ lastSyncAt: new Date(), lastSyncError: null })
          .where(eq(schema.integrations.id, integrationId));

        // Queue metrics computation
        await boss.send(JOBS.ACTIVITY_COMPUTE_METRICS, {
          activityId: dbActivityId,
          userId,
        });

        console.log(`Activity ${activityId} synced successfully`);
      } catch (error) {
        console.error(`Failed to sync activity ${activityId}:`, error);

        // Update last sync error
        await db
          .update(schema.integrations)
          .set({
            lastSyncError:
              error instanceof Error ? error.message : "Unknown error",
          })
          .where(eq(schema.integrations.id, integrationId));

        throw error; // Re-throw to trigger retry
      }
      }
    }
  );

  // Initial sync (after OAuth connect)
  await boss.work<SyncInitialJob>(
    JOBS.STRAVA_SYNC_INITIAL,
    { batchSize: 2 },
    async (jobs) => {
      for (const job of jobs) {
      const { integrationId, userId, provider: providerId } = job.data;
      console.log(`Starting initial sync for integration ${integrationId}`);

      const integration = await db.query.integrations.findFirst({
        where: eq(schema.integrations.id, integrationId),
      });

      if (!integration || integration.status !== "active") {
        console.log(`Integration ${integrationId} not active, skipping`);
        return;
      }

      const provider = getProvider(providerId);
      if (!provider) {
        console.error(`Provider ${providerId} not found`);
        return;
      }

      // Fetch last 30 days of activities
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const activities = await provider.getActivities(integration.accessToken, {
        after: thirtyDaysAgo,
        perPage: 100,
      });

      console.log(`Found ${activities.length} activities to sync`);

      // Queue individual sync jobs for each activity
      for (const activity of activities) {
        await boss.send(JOBS.STRAVA_SYNC_ACTIVITY, {
          integrationId,
          userId,
          activityId: activity.id,
          eventType: "create" as const,
        });
      }
      }
    }
  );

  // Full sync (manual trigger)
  await boss.work<SyncFullJob>(
    JOBS.STRAVA_SYNC_FULL,
    { batchSize: 1 },
    async (jobs) => {
      for (const job of jobs) {
      const { integrationId, userId, provider: providerId } = job.data;
      console.log(`Starting full sync for integration ${integrationId}`);

      // Similar to initial sync but fetches all activities
      const integration = await db.query.integrations.findFirst({
        where: eq(schema.integrations.id, integrationId),
      });

      if (!integration || integration.status !== "active") {
        return;
      }

      const provider = getProvider(providerId);
      if (!provider) {
        return;
      }

      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const activities = await provider.getActivities(
          integration.accessToken,
          {
            page,
            perPage: 100,
          }
        );

        if (activities.length === 0) {
          hasMore = false;
          break;
        }

        for (const activity of activities) {
          await boss.send(JOBS.STRAVA_SYNC_ACTIVITY, {
            integrationId,
            userId,
            activityId: activity.id,
            eventType: "create" as const,
          });
        }

        page++;

        // Safety limit
        if (page > 50) {
          console.warn("Reached page limit, stopping sync");
          break;
        }
      }
      }
    }
  );

  // Metrics computation
  await boss.work<{ activityId: number; userId: string }>(
    JOBS.ACTIVITY_COMPUTE_METRICS,
    { batchSize: 10 },
    async (jobs) => {
      for (const job of jobs) {
      const { activityId } = job.data;
      console.log(`Computing metrics for activity ${activityId}`);

      // TODO: Implement metrics computation
      // This will use the @trainstack/metrics package
      }
    }
  );

  console.log("Activity sync workers started");
}

// Start workers
startWorkers().catch(console.error);
