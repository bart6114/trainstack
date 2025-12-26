import type { FastifyInstance, FastifyRequest } from "fastify";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../../plugins/auth";
import { schema } from "../../lib/db";
import type { IntegrationStatus, AvailableProvider } from "@trainstack/types";

// Available providers configuration
const PROVIDERS: Record<string, AvailableProvider> = {
  strava: {
    id: "strava",
    name: "strava",
    displayName: "Strava",
    connected: false,
    capabilities: ["activities", "streams", "athlete_profile", "webhooks"],
  },
  // Future providers will be added here
  // garmin: { ... },
  // wahoo: { ... },
};

export default async function integrationRoutes(app: FastifyInstance) {
  // Apply auth to all routes
  app.addHook("preHandler", requireAuth);

  // List user's integrations
  app.get("/", async (request): Promise<{ data: IntegrationStatus[] }> => {
    const userId = request.session!.user.id;

    const integrations = await app.db.query.integrations.findMany({
      where: eq(schema.integrations.userId, userId),
    });

    return {
      data: integrations.map((i) => ({
        provider: i.provider,
        status: i.status,
        connectedAt: i.createdAt.toISOString(),
        lastSyncAt: i.lastSyncAt?.toISOString(),
        lastSyncError: i.lastSyncError ?? undefined,
        athleteId: i.providerUserId,
      })),
    };
  });

  // Get available providers
  app.get(
    "/providers",
    async (request): Promise<{ data: AvailableProvider[] }> => {
      const userId = request.session!.user.id;

      // Get user's connected integrations
      const userIntegrations = await app.db.query.integrations.findMany({
        where: eq(schema.integrations.userId, userId),
        columns: { provider: true, status: true },
      });

      const connectedProviders = new Set(
        userIntegrations
          .filter((i) => i.status === "active")
          .map((i) => i.provider)
      );

      // Return providers with connection status
      return {
        data: Object.values(PROVIDERS).map((p) => ({
          ...p,
          connected: connectedProviders.has(p.id as never),
        })),
      };
    }
  );

  // Initiate OAuth connection
  app.post(
    "/:provider/connect",
    async (
      request: FastifyRequest<{ Params: { provider: string } }>,
      reply
    ) => {
      const { provider } = request.params;

      if (!PROVIDERS[provider]) {
        return reply.status(400).send({ error: "Unknown provider" });
      }

      // For now, return instructions to use BetterAuth OAuth
      // In full implementation, this would generate the OAuth URL
      return {
        message: `Use /api/auth/sign-in/social?provider=${provider} to connect`,
        authUrl: `/api/auth/sign-in/social?provider=${provider}`,
      };
    }
  );

  // Manual sync for a provider
  app.post(
    "/:provider/sync",
    async (
      request: FastifyRequest<{ Params: { provider: string } }>,
      reply
    ) => {
      const { provider } = request.params;
      const userId = request.session!.user.id;

      const integration = await app.db.query.integrations.findFirst({
        where: and(
          eq(schema.integrations.userId, userId),
          eq(schema.integrations.provider, provider as never),
          eq(schema.integrations.status, "active")
        ),
      });

      if (!integration) {
        return reply.status(404).send({ error: "Integration not found" });
      }

      // Queue sync job
      const { JOBS } = await import("../../lib/boss");
      await app.boss.send(JOBS.STRAVA_SYNC_FULL, {
        userId,
        integrationId: integration.id,
        provider,
      });

      return { message: "Sync initiated" };
    }
  );

  // Disconnect integration
  app.delete(
    "/:provider",
    async (
      request: FastifyRequest<{ Params: { provider: string } }>,
      reply
    ) => {
      const { provider } = request.params;
      const userId = request.session!.user.id;

      const result = await app.db
        .update(schema.integrations)
        .set({ status: "revoked", updatedAt: new Date() })
        .where(
          and(
            eq(schema.integrations.userId, userId),
            eq(schema.integrations.provider, provider as never)
          )
        )
        .returning({ id: schema.integrations.id });

      if (result.length === 0) {
        return reply.status(404).send({ error: "Integration not found" });
      }

      return { message: "Integration disconnected" };
    }
  );

  // Get integration status
  app.get(
    "/:provider/status",
    async (
      request: FastifyRequest<{ Params: { provider: string } }>,
      reply
    ) => {
      const { provider } = request.params;
      const userId = request.session!.user.id;

      const integration = await app.db.query.integrations.findFirst({
        where: and(
          eq(schema.integrations.userId, userId),
          eq(schema.integrations.provider, provider as never)
        ),
      });

      if (!integration) {
        return { data: { connected: false } };
      }

      return {
        data: {
          connected: integration.status === "active",
          status: integration.status,
          lastSyncAt: integration.lastSyncAt?.toISOString(),
          lastSyncError: integration.lastSyncError,
        },
      };
    }
  );
}
