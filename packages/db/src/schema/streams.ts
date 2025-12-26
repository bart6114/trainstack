import {
  pgTable,
  integer,
  real,
  jsonb,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { activities } from "./activities";
import { timestamps } from "./users";

// ============================================
// Enums
// ============================================

export const streamTypeEnum = pgEnum("stream_type", [
  "time",
  "distance",
  "latlng",
  "altitude",
  "heartrate",
  "cadence",
  "watts",
  "temp",
  "moving",
  "grade_smooth",
  "velocity_smooth",
]);

// ============================================
// Tables
// ============================================

// Individual stream data stored separately for flexibility
export const activityStreams = pgTable(
  "activity_streams",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    activityId: integer("activity_id")
      .notNull()
      .references(() => activities.id, { onDelete: "cascade" }),
    streamType: streamTypeEnum("stream_type").notNull(),

    // Stream data stored as array
    // For latlng: array of [lat, lng] pairs
    // For others: array of numbers (or null for gaps)
    data: jsonb("data").notNull().$type<(number | null)[] | [number, number][]>(),

    // Original resolution info
    originalSize: integer("original_size"),
    resolution: integer("resolution"), // 1 = high, higher = more compressed

    ...timestamps,
  },
  (table) => [
    index("streams_activity_id_idx").on(table.activityId),
    index("streams_activity_stream_type_idx").on(
      table.activityId,
      table.streamType
    ),
  ]
);

// Laps/Intervals stored separately
export const activityLaps = pgTable(
  "activity_laps",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    activityId: integer("activity_id")
      .notNull()
      .references(() => activities.id, { onDelete: "cascade" }),
    lapIndex: integer("lap_index").notNull(),

    // Timing
    startTime: integer("start_time"), // seconds from activity start
    elapsedTime: integer("elapsed_time"),
    movingTime: integer("moving_time"),
    distance: real("distance"),

    // Metrics
    averageSpeed: real("average_speed"),
    maxSpeed: real("max_speed"),
    averageHeartrate: real("average_heartrate"),
    maxHeartrate: integer("max_heartrate"),
    averagePower: real("average_power"),
    maxPower: integer("max_power"),
    averageCadence: real("average_cadence"),

    // Elevation
    totalElevationGain: real("total_elevation_gain"),

    ...timestamps,
  },
  (table) => [index("laps_activity_id_idx").on(table.activityId)]
);

// ============================================
// Relations
// ============================================

export const activityStreamsRelations = relations(
  activityStreams,
  ({ one }) => ({
    activity: one(activities, {
      fields: [activityStreams.activityId],
      references: [activities.id],
    }),
  })
);

export const activityLapsRelations = relations(activityLaps, ({ one }) => ({
  activity: one(activities, {
    fields: [activityLaps.activityId],
    references: [activities.id],
  }),
}));

// ============================================
// Types
// ============================================

export type ActivityStream = typeof activityStreams.$inferSelect;
export type NewActivityStream = typeof activityStreams.$inferInsert;
export type StreamType = (typeof streamTypeEnum.enumValues)[number];
export type ActivityLap = typeof activityLaps.$inferSelect;
export type NewActivityLap = typeof activityLaps.$inferInsert;
