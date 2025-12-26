import PgBoss from "pg-boss";
import { getEnv } from "./env";

let boss: PgBoss | null = null;

export async function getBoss(): Promise<PgBoss> {
  if (!boss) {
    boss = new PgBoss(getEnv().DATABASE_URL);

    boss.on("error", (error) => {
      console.error("pg-boss error:", error);
    });

    await boss.start();
    console.log("pg-boss started");
  }
  return boss;
}

export async function stopBoss(): Promise<void> {
  if (boss) {
    await boss.stop();
    boss = null;
    console.log("pg-boss stopped");
  }
}

// Job names as constants
export const JOBS = {
  STRAVA_SYNC_ACTIVITY: "strava.sync.activity",
  STRAVA_SYNC_INITIAL: "strava.sync.initial",
  STRAVA_SYNC_FULL: "strava.sync.full",
  INTEGRATION_REFRESH_TOKEN: "integration.refresh-token",
  ACTIVITY_COMPUTE_METRICS: "activity.compute-metrics",
} as const;

export type JobName = (typeof JOBS)[keyof typeof JOBS];
