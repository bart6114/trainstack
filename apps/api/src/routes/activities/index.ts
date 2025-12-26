import type { FastifyInstance, FastifyRequest } from "fastify";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "../../plugins/auth";
import { schema } from "../../lib/db";
import type {
  ActivityListItem,
  ActivityDetail,
  PaginatedResponse,
  ActivityStreamsResponse,
} from "@trainstack/types";

const listQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  type: z.string().optional(),
  source: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

const streamsQuerySchema = z.object({
  types: z.string().optional(), // comma-separated list
});

export default async function activityRoutes(app: FastifyInstance) {
  // Apply auth to all routes
  app.addHook("preHandler", requireAuth);

  // List activities
  app.get(
    "/",
    async (
      request: FastifyRequest<{
        Querystring: z.infer<typeof listQuerySchema>;
      }>
    ): Promise<PaginatedResponse<ActivityListItem>> => {
      const query = listQuerySchema.parse(request.query);
      const { page, limit, type, source, startDate, endDate } = query;
      const userId = request.session!.user.id;
      const offset = (page - 1) * limit;

      // Build conditions
      const conditions = [eq(schema.activities.userId, userId)];

      if (type) {
        conditions.push(eq(schema.activities.type, type as never));
      }
      if (source) {
        conditions.push(eq(schema.activities.source, source as never));
      }
      if (startDate) {
        conditions.push(gte(schema.activities.startTime, new Date(startDate)));
      }
      if (endDate) {
        conditions.push(lte(schema.activities.startTime, new Date(endDate)));
      }

      const activities = await app.db.query.activities.findMany({
        where: and(...conditions),
        orderBy: desc(schema.activities.startTime),
        limit: limit + 1, // Fetch one extra to check hasMore
        offset,
      });

      const hasMore = activities.length > limit;
      const data = activities.slice(0, limit);

      return {
        data: data.map((a) => ({
          id: a.id,
          name: a.name,
          type: a.type,
          sportType: a.sportType ?? undefined,
          startTime: a.startTime.toISOString(),
          elapsedTime: a.elapsedTime,
          movingTime: a.movingTime ?? undefined,
          distance: a.distance ?? undefined,
          totalElevationGain: a.totalElevationGain ?? undefined,
          averageHeartrate: a.averageHeartrate ?? undefined,
          averagePower: a.averagePower ?? undefined,
          trainingStressScore: a.trainingStressScore ?? undefined,
          source: a.source ?? undefined,
          hasStreams: a.hasStreams,
        })),
        pagination: {
          page,
          limit,
          total: -1, // Would need a count query for exact total
          hasMore,
        },
      };
    }
  );

  // Get single activity
  app.get(
    "/:id",
    async (
      request: FastifyRequest<{ Params: { id: string } }>,
      reply
    ): Promise<{ data: ActivityDetail } | void> => {
      const { id } = request.params;
      const userId = request.session!.user.id;

      const activity = await app.db.query.activities.findFirst({
        where: and(
          eq(schema.activities.id, Number(id)),
          eq(schema.activities.userId, userId)
        ),
      });

      if (!activity) {
        return reply.status(404).send({ error: "Activity not found" });
      }

      return {
        data: {
          id: activity.id,
          name: activity.name,
          description: activity.description ?? undefined,
          type: activity.type,
          sportType: activity.sportType ?? undefined,
          startTime: activity.startTime.toISOString(),
          elapsedTime: activity.elapsedTime,
          movingTime: activity.movingTime ?? undefined,
          distance: activity.distance ?? undefined,
          totalElevationGain: activity.totalElevationGain ?? undefined,
          averageSpeed: activity.averageSpeed ?? undefined,
          maxSpeed: activity.maxSpeed ?? undefined,
          averageHeartrate: activity.averageHeartrate ?? undefined,
          maxHeartrate: activity.maxHeartrate ?? undefined,
          averagePower: activity.averagePower ?? undefined,
          maxPower: activity.maxPower ?? undefined,
          normalizedPower: activity.normalizedPower ?? undefined,
          intensityFactor: activity.intensityFactor ?? undefined,
          trainingStressScore: activity.trainingStressScore ?? undefined,
          averageCadence: activity.averageCadence ?? undefined,
          calories: activity.calories ?? undefined,
          kilojoules: activity.kilojoules ?? undefined,
          startLatlng: activity.startLatlng ?? undefined,
          endLatlng: activity.endLatlng ?? undefined,
          timezone: activity.timezone ?? undefined,
          deviceName: activity.deviceName ?? undefined,
          powerZoneDistribution: activity.powerZoneDistribution ?? undefined,
          hrZoneDistribution: activity.hrZoneDistribution ?? undefined,
          paceZoneDistribution: activity.paceZoneDistribution ?? undefined,
          splits: activity.splits ?? undefined,
          source: activity.source ?? undefined,
          hasStreams: activity.hasStreams,
        },
      };
    }
  );

  // Get activity streams
  app.get(
    "/:id/streams",
    async (
      request: FastifyRequest<{
        Params: { id: string };
        Querystring: z.infer<typeof streamsQuerySchema>;
      }>,
      reply
    ): Promise<{ data: ActivityStreamsResponse } | void> => {
      const { id } = request.params;
      const { types } = streamsQuerySchema.parse(request.query);
      const userId = request.session!.user.id;

      // Verify activity belongs to user
      const activity = await app.db.query.activities.findFirst({
        where: and(
          eq(schema.activities.id, Number(id)),
          eq(schema.activities.userId, userId)
        ),
        columns: { id: true },
      });

      if (!activity) {
        return reply.status(404).send({ error: "Activity not found" });
      }

      // Get requested stream types
      const requestedTypes = types?.split(",") ?? [
        "time",
        "heartrate",
        "watts",
        "latlng",
        "altitude",
      ];

      const streams = await app.db.query.activityStreams.findMany({
        where: eq(schema.activityStreams.activityId, Number(id)),
      });

      const result: ActivityStreamsResponse = {};
      for (const stream of streams) {
        if (requestedTypes.includes(stream.streamType)) {
          // TypeScript doesn't know the exact stream type, so we cast
          (result as Record<string, unknown>)[stream.streamType] = stream.data;
        }
      }

      return { data: result };
    }
  );

  // Delete activity
  app.delete(
    "/:id",
    async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
      const { id } = request.params;
      const userId = request.session!.user.id;

      const result = await app.db
        .delete(schema.activities)
        .where(
          and(
            eq(schema.activities.id, Number(id)),
            eq(schema.activities.userId, userId)
          )
        )
        .returning({ id: schema.activities.id });

      if (result.length === 0) {
        return reply.status(404).send({ error: "Activity not found" });
      }

      return { message: "Activity deleted" };
    }
  );

  // Trigger manual sync
  app.post("/sync", async (request, reply) => {
    const userId = request.session!.user.id;

    // Get user's active integrations
    const integrations = await app.db.query.integrations.findMany({
      where: and(
        eq(schema.integrations.userId, userId),
        eq(schema.integrations.status, "active")
      ),
    });

    if (integrations.length === 0) {
      return reply
        .status(400)
        .send({ error: "No active integrations found" });
    }

    // Queue sync jobs for each integration
    const { JOBS } = await import("../../lib/boss");
    for (const integration of integrations) {
      await app.boss.send(JOBS.STRAVA_SYNC_FULL, {
        userId,
        integrationId: integration.id,
        provider: integration.provider,
      });
    }

    return {
      message: "Sync initiated",
      data: { integrationsQueued: integrations.length },
    };
  });
}
