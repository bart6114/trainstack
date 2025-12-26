import type { Ionicons } from "@expo/vector-icons";

export function formatDuration(seconds: number, includeSeconds = false): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (includeSeconds) {
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function formatDistance(meters?: number, precision = 1): string {
  if (!meters) return "-";
  const km = meters / 1000;
  return `${km.toFixed(precision)} km`;
}

export function formatPace(speedMs?: number): string {
  if (!speedMs || speedMs === 0) return "-";
  const paceSecsPerKm = 1000 / speedMs;
  const mins = Math.floor(paceSecsPerKm / 60);
  const secs = Math.round(paceSecsPerKm % 60);
  return `${mins}:${secs.toString().padStart(2, "0")} /km`;
}

export function getActivityIcon(type: string): keyof typeof Ionicons.glyphMap {
  const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
    run: "walk",
    ride: "bicycle",
    swim: "water",
    walk: "footsteps",
    hike: "trail-sign",
    virtual_ride: "desktop",
    virtual_run: "desktop",
    weight_training: "barbell",
    workout: "fitness",
  };
  return icons[type] || "fitness";
}
