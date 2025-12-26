import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "@trainstack/db/schema";
import { getEnv } from "./env";

let db: ReturnType<typeof createDb> | null = null;

function createDb() {
  const sql = neon(getEnv().DATABASE_URL);
  return drizzle(sql, { schema });
}

export function getDb() {
  if (!db) {
    db = createDb();
  }
  return db;
}

export type Database = ReturnType<typeof getDb>;
export { schema };
