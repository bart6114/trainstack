import { z } from "zod";

const envSchema = z.object({
  // Server
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  // Database
  DATABASE_URL: z.string().url(),

  // BetterAuth
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),

  // Strava
  STRAVA_CLIENT_ID: z.string(),
  STRAVA_CLIENT_SECRET: z.string(),
  STRAVA_WEBHOOK_VERIFY_TOKEN: z.string(),

  // API
  API_URL: z.string().url(),
});

export type Env = z.infer<typeof envSchema>;

let env: Env | null = null;

export function getEnv(): Env {
  if (!env) {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
      console.error("Invalid environment variables:");
      console.error(result.error.format());
      throw new Error("Invalid environment variables");
    }
    env = result.data;
  }
  return env;
}

export function isDev(): boolean {
  return getEnv().NODE_ENV === "development";
}

export function isProd(): boolean {
  return getEnv().NODE_ENV === "production";
}
