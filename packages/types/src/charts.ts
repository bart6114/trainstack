/**
 * Chart Types
 * Types for Victory Native chart components
 */

import type { ViewStyle } from "react-native";

// ============================================
// Chart Component Interface
// ============================================

export interface ChartComponentProps<TData = unknown> {
  data: TData;
  width?: number;
  height?: number;
  style?: ViewStyle;
  theme?: ChartTheme;
  interactive?: boolean;
  onDataPointPress?: (point: DataPoint) => void;
}

export interface ChartTheme {
  backgroundColor: string;
  gridColor: string;
  axisColor: string;
  labelColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColors: string[];
}

export interface DataPoint {
  x: number;
  y: number;
  label?: string;
  metadata?: Record<string, unknown>;
}

// ============================================
// Time Series Chart Data
// ============================================

export interface TimeSeriesData {
  points: TimeSeriesPoint[];
  xLabel: string;
  yLabel: string;
  unit: string;
}

export interface TimeSeriesPoint {
  timestamp: number; // seconds from start
  value: number;
  smoothedValue?: number;
}

// ============================================
// Zone Chart Data
// ============================================

export interface ZoneChartData {
  zones: ZoneData[];
  totalTime: number;
}

export interface ZoneData {
  zone: number;
  name: string;
  time: number;
  percentage: number;
  color: string;
}

// ============================================
// Split Chart Data
// ============================================

export interface SplitChartData {
  splits: SplitData[];
  unit: "km" | "mi";
}

export interface SplitData {
  number: number;
  pace: number; // seconds per km/mi
  heartrate?: number;
  power?: number;
  elevation: number;
  isHighlighted?: boolean;
}

// ============================================
// Map Data
// ============================================

export interface MapData {
  coordinates: [number, number][]; // [lat, lng]
  startPoint: [number, number];
  endPoint: [number, number];
  colorByMetric?: "heartrate" | "power" | "pace" | "elevation";
  metricValues?: number[];
}

// ============================================
// Chart Registry
// ============================================

/**
 * Registration interface for pluggable charts
 */
export interface ChartRegistration {
  id: string;
  name: string;
  description: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: React.ComponentType<ChartComponentProps<any>>;
  supportedActivityTypes: string[];
  requiredStreams: string[];
  category: "performance" | "zones" | "splits" | "map" | "comparison";
}

// ============================================
// Default Theme
// ============================================

export const DEFAULT_CHART_THEME: ChartTheme = {
  backgroundColor: "#FFFFFF",
  gridColor: "#E5E7EB",
  axisColor: "#9CA3AF",
  labelColor: "#374151",
  primaryColor: "#0EA5E9",
  secondaryColor: "#F97316",
  accentColors: [
    "#0EA5E9",
    "#F97316",
    "#10B981",
    "#8B5CF6",
    "#EC4899",
    "#F59E0B",
  ],
};

export const DARK_CHART_THEME: ChartTheme = {
  backgroundColor: "#1F2937",
  gridColor: "#374151",
  axisColor: "#6B7280",
  labelColor: "#D1D5DB",
  primaryColor: "#38BDF8",
  secondaryColor: "#FB923C",
  accentColors: [
    "#38BDF8",
    "#FB923C",
    "#34D399",
    "#A78BFA",
    "#F472B6",
    "#FBBF24",
  ],
};
