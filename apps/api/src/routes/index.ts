import type { FastifyInstance } from "fastify";
import userRoutes from "./users";
import activityRoutes from "./activities";
import integrationRoutes from "./integrations";
import webhookRoutes from "./webhooks";

export async function registerRoutes(app: FastifyInstance) {
  // Health check
  app.get("/health", async () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  }));

  // API version prefix
  app.register(
    async (api) => {
      // Note: Auth routes are handled by the auth plugin at /api/auth/*

      // Protected routes
      api.register(userRoutes, { prefix: "/users" });
      api.register(activityRoutes, { prefix: "/activities" });
      api.register(integrationRoutes, { prefix: "/integrations" });

      // Webhook routes (no auth required, verified differently)
      api.register(webhookRoutes, { prefix: "/webhooks" });
    },
    { prefix: "/api/v1" }
  );
}
