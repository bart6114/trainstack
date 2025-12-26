import type { FastifyInstance } from "fastify";
import stravaWebhook from "./strava";

export default async function webhookRoutes(app: FastifyInstance) {
  // Strava webhooks
  app.register(stravaWebhook, { prefix: "/strava" });
}
