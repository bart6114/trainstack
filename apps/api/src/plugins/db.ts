import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { getDb, type Database } from "../lib/db";

declare module "fastify" {
  interface FastifyInstance {
    db: Database;
  }
}

async function dbPlugin(app: FastifyInstance) {
  const db = getDb();
  app.decorate("db", db);

  app.log.info("Database connection established");
}

export default fp(dbPlugin, { name: "db" });
