/**
 * API Types
 * Types for API requests and responses
 */

// ============================================
// Pagination
// ============================================

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

// ============================================
// Activity Filters
// ============================================

export interface ActivityFilters extends PaginationParams {
  type?: string;
  source?: string;
  startDate?: string; // ISO date string
  endDate?: string; // ISO date string
}

// ============================================
// API Responses
// ============================================

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}

// ============================================
// Activity API Types
// ============================================

export interface ActivityListItem {
  id: number;
  name: string;
  type: string;
  sportType?: string;
  startTime: string;
  elapsedTime: number;
  movingTime?: number;
  distance?: number;
  totalElevationGain?: number;
  averageHeartrate?: number;
  averagePower?: number;
  trainingStressScore?: number;
  source?: string;
  hasStreams: boolean;
}

export interface ActivityDetail extends ActivityListItem {
  description?: string;
  maxSpeed?: number;
  averageSpeed?: number;
  maxHeartrate?: number;
  maxPower?: number;
  normalizedPower?: number;
  intensityFactor?: number;
  averageCadence?: number;
  calories?: number;
  kilojoules?: number;
  startLatlng?: [number, number];
  endLatlng?: [number, number];
  timezone?: string;
  deviceName?: string;
  powerZoneDistribution?: number[];
  hrZoneDistribution?: number[];
  paceZoneDistribution?: number[];
  splits?: ActivitySplit[];
}

export interface ActivitySplit {
  splitNumber: number;
  distance: number;
  elapsedTime: number;
  movingTime: number;
  elevationDifference: number;
  averageSpeed: number;
  averageHeartrate?: number;
  averagePower?: number;
}

export interface ActivityStreamsResponse {
  time?: number[];
  distance?: number[];
  latlng?: [number, number][];
  altitude?: number[];
  heartrate?: number[];
  cadence?: number[];
  watts?: number[];
  velocity_smooth?: number[];
  grade_smooth?: number[];
}

export interface ActivityMetricsResponse {
  normalizedPower?: number;
  intensityFactor?: number;
  trainingStressScore?: number;
  variabilityIndex?: number;
  efficiencyFactor?: number;
  hrss?: number;
  trimp?: number;
  powerZoneDistribution?: {
    zone: number;
    name: string;
    timeInZone: number;
    percentage: number;
  }[];
  hrZoneDistribution?: {
    zone: number;
    name: string;
    timeInZone: number;
    percentage: number;
  }[];
}

// ============================================
// Integration API Types
// ============================================

export interface IntegrationStatus {
  provider: string;
  status: "active" | "expired" | "revoked" | "error";
  connectedAt: string;
  lastSyncAt?: string;
  lastSyncError?: string;
  athleteId?: string;
}

export interface AvailableProvider {
  id: string;
  name: string;
  displayName: string;
  connected: boolean;
  capabilities: string[];
}

// ============================================
// User API Types
// ============================================

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  image?: string;
}

export interface AthleteProfileUpdate {
  ftp?: number;
  lthr?: number;
  maxHr?: number;
  restingHr?: number;
  weight?: number; // grams
  thresholdPace?: number; // seconds per km
  powerZones?: number[];
  hrZones?: number[];
  paceZones?: number[];
}
