import "./preload"; // Must be first - loads .env before other imports

import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import sensible from "@fastify/sensible";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";

import { getEnv, isDev } from "./lib/env";
import dbPlugin from "./plugins/db";
import authPlugin from "./plugins/auth";
import bossPlugin from "./plugins/boss";
import { registerRoutes } from "./routes";

async function main() {
  const env = getEnv();

  const app = Fastify({
    logger: {
      level: isDev() ? "debug" : "info",
      transport: isDev()
        ? {
            target: "pino-pretty",
            options: {
              colorize: true,
            },
          }
        : undefined,
    },
  });

  // Register core plugins
  await app.register(cors, {
    origin: isDev()
      ? true
      : [env.API_URL, "trainstack://"],
    credentials: true,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false, // Disable for API
  });

  await app.register(sensible);
  await app.register(cookie);

  await app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute",
  });

  // Register app plugins
  await app.register(dbPlugin);
  await app.register(bossPlugin);
  await app.register(authPlugin);

  // Register routes
  await registerRoutes(app);

  // Start workers
  await import("./workers/activity-sync.worker");

  // Graceful shutdown
  const signals = ["SIGINT", "SIGTERM"] as const;
  for (const signal of signals) {
    process.on(signal, async () => {
      app.log.info(`Received ${signal}, shutting down...`);
      await app.close();
      process.exit(0);
    });
  }

  // Start server
  try {
    await app.listen({ port: env.PORT, host: "0.0.0.0" });
    app.log.info(`Server running at http://localhost:${env.PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
