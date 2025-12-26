import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users, timestamps } from "./users";

// ============================================
// Enums
// ============================================

export const integrationProviderEnum = pgEnum("integration_provider", [
  "strava",
  "garmin",
  "wahoo",
  "polar",
  "zwift",
]);

export const integrationStatusEnum = pgEnum("integration_status", [
  "active",
  "expired",
  "revoked",
  "error",
]);

// ============================================
// Tables
// ============================================

export const integrations = pgTable("integrations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  provider: integrationProviderEnum("provider").notNull(),
  status: integrationStatusEnum("status").default("active").notNull(),

  // Provider identification
  providerUserId: text("provider_user_id").notNull(),

  // OAuth tokens (should be encrypted at rest in production)
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  scope: text("scope"),

  // Provider-specific data (profile info, preferences, etc.)
  providerData: jsonb("provider_data").$type<Record<string, unknown>>(),

  // Sync tracking
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  lastSyncError: text("last_sync_error"),

  ...timestamps,
});

// Webhook subscriptions tracking (one per provider, not per user)
export const webhookSubscriptions = pgTable("webhook_subscriptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  provider: integrationProviderEnum("provider").notNull().unique(),
  subscriptionId: text("subscription_id").notNull(),
  callbackUrl: text("callback_url").notNull(),
  verifyToken: text("verify_token").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...timestamps,
});

// ============================================
// Relations
// ============================================

export const integrationsRelations = relations(integrations, ({ one }) => ({
  user: one(users, {
    fields: [integrations.userId],
    references: [users.id],
  }),
}));

// ============================================
// Types
// ============================================

export type Integration = typeof integrations.$inferSelect;
export type NewIntegration = typeof integrations.$inferInsert;
export type IntegrationProvider = (typeof integrationProviderEnum.enumValues)[number];
export type IntegrationStatus = (typeof integrationStatusEnum.enumValues)[number];
export type WebhookSubscription = typeof webhookSubscriptions.$inferSelect;
