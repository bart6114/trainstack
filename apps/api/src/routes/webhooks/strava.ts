import type { FastifyInstance, FastifyRequest } from "fastify";
import { eq } from "drizzle-orm";
import { getEnv } from "../../lib/env";
import { schema } from "../../lib/db";
import { JOBS } from "../../lib/boss";

interface StravaWebhookEvent {
  aspect_type: "create" | "update" | "delete";
  event_time: number;
  object_id: number;
  object_type: "activity" | "athlete";
  owner_id: number;
  subscription_id: number;
  updates?: Record<string, unknown>;
}

interface StravaWebhookVerification {
  "hub.mode": string;
  "hub.challenge": string;
  "hub.verify_token": string;
}

export default async function stravaWebhook(app: FastifyInstance) {
  // Webhook verification (Strava sends GET to verify subscription)
  app.get(
    "/",
    async (
      request: FastifyRequest<{ Querystring: StravaWebhookVerification }>,
      reply
    ) => {
      const {
        "hub.mode": mode,
        "hub.challenge": challenge,
        "hub.verify_token": verifyToken,
      } = request.query;

      if (mode !== "subscribe") {
        return reply.status(400).send({ error: "Invalid mode" });
      }

      // Verify token matches what we set when creating subscription
      const expectedToken = getEnv().STRAVA_WEBHOOK_VERIFY_TOKEN;
      if (verifyToken !== expectedToken) {
        app.log.warn("Invalid Strava webhook verify token received");
        return reply.status(403).send({ error: "Invalid verify token" });
      }

      app.log.info("Strava webhook subscription verified");
      return { "hub.challenge": challenge };
    }
  );

  // Webhook events (Strava sends POST with events)
  app.post(
    "/",
    async (
      request: FastifyRequest<{ Body: StravaWebhookEvent }>,
      reply
    ) => {
      const event = request.body;

      app.log.info(
        { event },
        `Received Strava webhook: ${event.object_type}.${event.aspect_type}`
      );

      // Handle athlete deauthorization
      if (event.object_type === "athlete" && event.aspect_type === "update") {
        // Check if this is a deauthorization
        if (event.updates?.authorized === "false") {
          app.log.info(
            { ownerId: event.owner_id },
            "Athlete deauthorized Strava integration"
          );

          // Mark integration as revoked
          await app.db
            .update(schema.integrations)
            .set({ status: "revoked", updatedAt: new Date() })
            .where(eq(schema.integrations.providerUserId, String(event.owner_id)));
        }

        return reply.status(200).send();
      }

      // Handle activity events
      if (event.object_type === "activity") {
        // Find the integration for this Strava athlete
        const integration = await app.db.query.integrations.findFirst({
          where: eq(
            schema.integrations.providerUserId,
            String(event.owner_id)
          ),
        });

        if (!integration) {
          app.log.warn(
            { ownerId: event.owner_id },
            "Received webhook for unknown Strava user"
          );
          return reply.status(200).send();
        }

        // Queue the appropriate job based on event type
        if (event.aspect_type === "create" || event.aspect_type === "update") {
          await app.boss.send(JOBS.STRAVA_SYNC_ACTIVITY, {
            integrationId: integration.id,
            userId: integration.userId,
            activityId: String(event.object_id),
            eventType: event.aspect_type,
          });
        } else if (event.aspect_type === "delete") {
          // Delete the activity from our database
          await app.db
            .delete(schema.activities)
            .where(eq(schema.activities.externalId, String(event.object_id)));
        }
      }

      // Strava expects 200 within 2 seconds
      return reply.status(200).send();
    }
  );
}
