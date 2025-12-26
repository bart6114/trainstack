/**
 * Metrics Types
 * Types for training metrics calculations (TSS, NP, IF, zones, etc.)
 */

import type { StreamType } from "./integration";

// ============================================
// Athlete Profile for Calculations
// ============================================

export interface AthleteProfile {
  ftp?: number; // Functional Threshold Power (watts)
  lthr?: number; // Lactate Threshold Heart Rate (bpm)
  maxHr?: number; // Max Heart Rate (bpm)
  restingHr?: number; // Resting Heart Rate (bpm)
  weight?: number; // Weight in kg
  thresholdPace?: number; // Threshold pace (seconds per km)

  // Zone boundaries (percentages or absolute values)
  powerZones?: number[];
  hrZones?: number[];
  paceZones?: number[];
}

// ============================================
// Metric Calculator Interface
// ============================================

export interface MetricCalculator<TInput, TOutput> {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly requiredStreams: StreamType[];
  readonly requiredAthleteFields: (keyof AthleteProfile)[];

  calculate(input: TInput, athleteProfile?: AthleteProfile): TOutput;
  validate(input: TInput): boolean;
}

// ============================================
// Power Metrics
// ============================================

export interface PowerMetrics {
  normalizedPower: number; // NP
  intensityFactor: number; // IF = NP / FTP
  trainingStressScore: number; // TSS
  variabilityIndex: number; // VI = NP / Avg Power
  efficiencyFactor?: number; // EF = NP / Avg HR
}

export interface PowerCalculatorInput {
  watts: number[];
  time: number[];
  movingTime: number; // seconds
  averagePower: number;
  averageHeartrate?: number;
}

// ============================================
// Zone Distribution
// ============================================

export interface ZoneDistribution {
  zones: ZoneBucket[];
  totalTime: number;
}

export interface ZoneBucket {
  zone: number;
  name: string;
  lowerBound: number;
  upperBound: number;
  timeInZone: number; // seconds
  percentageOfTime: number;
  color: string;
}

// ============================================
// Heart Rate Metrics
// ============================================

export interface HeartRateMetrics {
  averageHr: number;
  maxHr: number;
  hrss?: number; // Heart Rate Stress Score
  trimp?: number; // Training Impulse
  hrZoneDistribution: ZoneDistribution;
}

export interface HeartRateCalculatorInput {
  heartrate: number[];
  time: number[];
  movingTime: number;
}

// ============================================
// Pace Metrics
// ============================================

export interface PaceMetrics {
  averagePace: number; // seconds per km
  normalizedGradedPace?: number;
  paceZoneDistribution: ZoneDistribution;
}

export interface PaceCalculatorInput {
  velocity_smooth: number[]; // m/s
  time: number[];
  grade_smooth?: number[]; // for graded pace
  movingTime: number;
}

// ============================================
// Splits
// ============================================

export interface SplitMetrics {
  splits: Split[];
  bestSplit?: Split;
  averageSplitTime: number;
}

export interface Split {
  number: number;
  distance: number; // meters
  time: number; // seconds
  pace: number; // seconds per km
  elevationChange: number;
  heartrate?: number;
  power?: number;
  cadence?: number;
}

export interface SplitCalculatorInput {
  distance: number[];
  time: number[];
  altitude?: number[];
  heartrate?: number[];
  watts?: number[];
  cadence?: number[];
  splitDistance: number; // meters (e.g., 1000 for 1km splits)
}

// ============================================
// Default Zone Configurations
// ============================================

export const DEFAULT_POWER_ZONES = {
  names: [
    "Recovery",
    "Endurance",
    "Tempo",
    "Threshold",
    "VO2max",
    "Anaerobic",
    "Neuromuscular",
  ],
  percentages: [0, 55, 75, 90, 105, 120, 150, Infinity], // % of FTP
  colors: [
    "#CCCCCC",
    "#00BFFF",
    "#32CD32",
    "#FFD700",
    "#FF8C00",
    "#FF4500",
    "#8B0000",
  ],
} as const;

export const DEFAULT_HR_ZONES = {
  names: ["Zone 1", "Zone 2", "Zone 3", "Zone 4", "Zone 5"],
  percentages: [0, 60, 70, 80, 90, 100], // % of Max HR or LTHR-based
  colors: ["#CCCCCC", "#00BFFF", "#32CD32", "#FFD700", "#FF4500"],
} as const;

export const DEFAULT_PACE_ZONES = {
  names: ["Recovery", "Easy", "Tempo", "Threshold", "Interval", "Repetition"],
  percentages: [0, 75, 85, 95, 100, 105, 120], // % of threshold pace (inverted - faster = higher %)
  colors: ["#CCCCCC", "#00BFFF", "#32CD32", "#FFD700", "#FF8C00", "#FF4500"],
} as const;
