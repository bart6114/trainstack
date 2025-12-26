import {
  pgTable,
  text,
  timestamp,
  integer,
  real,
  jsonb,
  pgEnum,
  index,
  boolean,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users, timestamps } from "./users";
import { integrations, integrationProviderEnum } from "./integrations";

// ============================================
// Enums
// ============================================

export const activityTypeEnum = pgEnum("activity_type", [
  "run",
  "ride",
  "swim",
  "walk",
  "hike",
  "virtual_ride",
  "virtual_run",
  "weight_training",
  "workout",
  "other",
]);

// ============================================
// Types for JSONB columns
// ============================================

export interface ActivitySplit {
  splitNumber: number;
  distance: number; // meters
  elapsedTime: number; // seconds
  movingTime: number;
  elevationDifference: number;
  averageSpeed: number;
  averageHeartrate?: number;
  averagePower?: number;
  paceZone?: number;
}

// ============================================
// Tables
// ============================================

export const activities = pgTable(
  "activities",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    integrationId: integer("integration_id").references(() => integrations.id, {
      onDelete: "set null",
    }),

    // External reference
    externalId: text("external_id"), // ID from Strava/Garmin/etc
    source: integrationProviderEnum("source"),

    // Basic info
    name: text("name").notNull(),
    description: text("description"),
    type: activityTypeEnum("type").notNull(),
    sportType: text("sport_type"), // More specific (e.g., 'GravelRide', 'TrailRun')

    // Timing
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }),
    elapsedTime: integer("elapsed_time").notNull(), // seconds
    movingTime: integer("moving_time"), // seconds

    // Distance & Elevation
    distance: real("distance"), // meters
    totalElevationGain: real("total_elevation_gain"), // meters
    totalElevationLoss: real("total_elevation_loss"),
    elevHigh: real("elev_high"),
    elevLow: real("elev_low"),

    // Speed/Pace
    averageSpeed: real("average_speed"), // m/s
    maxSpeed: real("max_speed"),

    // Power metrics
    averagePower: real("average_power"), // watts
    maxPower: integer("max_power"),
    normalizedPower: real("normalized_power"),
    weightedAveragePower: real("weighted_average_power"),
    intensityFactor: real("intensity_factor"),
    trainingStressScore: real("training_stress_score"),
    kilojoules: real("kilojoules"),

    // Heart rate
    averageHeartrate: real("average_heartrate"),
    maxHeartrate: integer("max_heartrate"),

    // Cadence
    averageCadence: real("average_cadence"),

    // Running specific
    averagePace: real("average_pace"), // seconds per meter

    // Calories
    calories: integer("calories"),

    // Location
    startLatlng: jsonb("start_latlng").$type<[number, number]>(),
    endLatlng: jsonb("end_latlng").$type<[number, number]>(),
    timezone: text("timezone"),

    // Gear
    gearId: text("gear_id"),

    // Device info
    deviceName: text("device_name"),

    // Computed zone distributions (cached for performance)
    powerZoneDistribution: jsonb("power_zone_distribution").$type<number[]>(),
    hrZoneDistribution: jsonb("hr_zone_distribution").$type<number[]>(),
    paceZoneDistribution: jsonb("pace_zone_distribution").$type<number[]>(),

    // Splits (cached)
    splits: jsonb("splits").$type<ActivitySplit[]>(),

    // Flags
    hasStreams: boolean("has_streams").default(false).notNull(),
    isManual: boolean("is_manual").default(false).notNull(),

    // Raw data from provider (for debugging/reprocessing)
    rawData: jsonb("raw_data"),

    ...timestamps,
  },
  (table) => [
    index("activities_user_id_idx").on(table.userId),
    index("activities_start_time_idx").on(table.startTime),
    index("activities_user_start_time_idx").on(table.userId, table.startTime),
    index("activities_external_id_idx").on(table.externalId, table.source),
  ]
);

// ============================================
// Relations
// ============================================

export const activitiesRelations = relations(activities, ({ one }) => ({
  user: one(users, {
    fields: [activities.userId],
    references: [users.id],
  }),
  integration: one(integrations, {
    fields: [activities.integrationId],
    references: [integrations.id],
  }),
}));

// ============================================
// Types
// ============================================

export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;
export type ActivityType = (typeof activityTypeEnum.enumValues)[number];
