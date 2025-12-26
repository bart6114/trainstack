import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb, schema } from "./db";
import { getEnv, isDev } from "./env";

export const auth = betterAuth({
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // Enable in production
  },

  // Strava OAuth will be added when implementing the integration
  // socialProviders: {
  //   strava: {
  //     clientId: getEnv().STRAVA_CLIENT_ID,
  //     clientSecret: getEnv().STRAVA_CLIENT_SECRET,
  //     scope: "read,activity:read_all,profile:read_all",
  //   },
  // },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // Update session every 24 hours
  },

  trustedOrigins: [
    "trainstack://", // Expo app scheme
    getEnv().API_URL,
    "http://localhost:8081", // Expo web dev server
  ],

  secret: getEnv().BETTER_AUTH_SECRET,
  baseURL: getEnv().BETTER_AUTH_URL,

  // Cookie settings for development (same-site localhost)
  advanced: {
    crossSubDomainCookies: {
      enabled: isDev(),
      domain: isDev() ? "localhost" : undefined,
    },
  },
});

export type Auth = typeof auth;
