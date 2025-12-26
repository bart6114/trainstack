import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { getBoss, stopBoss } from "../lib/boss";
import type PgBoss from "pg-boss";

declare module "fastify" {
  interface FastifyInstance {
    boss: PgBoss;
  }
}

async function bossPlugin(app: FastifyInstance) {
  const boss = await getBoss();
  app.decorate("boss", boss);

  // Graceful shutdown
  app.addHook("onClose", async () => {
    await stopBoss();
  });

  app.log.info("pg-boss initialized");
}

export default fp(bossPlugin, { name: "boss" });
