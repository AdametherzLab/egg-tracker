/** Daily egg production record for a specific coop and breed. */
export interface EggEntry {
  /** ISO 8601 date string (YYYY-MM-DD) when eggs were collected. */
  readonly date: string;
  /** Unique identifier for the coop (e.g., "coop-a", "main-house"). */
  readonly coopId: string;
  /** Breed identifier (e.g., "Rhode Island Red", "Leghorn"). */
  readonly breed: string;
  /** Number of eggs collected (non-negative integer). */
  readonly count: number;
  /** Optional notes about weather, disturbances, or health issues. */
  readonly notes?: string;
}

/** Configuration metadata for a chicken coop and its inhabitants. */
export interface CoopConfig {
  /** Unique identifier for the coop (used in EggEntry.coopId). */
  readonly id: string;
  /** Human-readable name for the coop. */
  readonly name: string;
  /** Primary breed housed in this coop. */
  readonly breed: string;
  /** ISO 8601 date when the coop was established or flock acquired. */
  readonly establishedDate?: string;
  /** Maximum flock capacity (optional planning field). */
  readonly capacity?: number;
}

/** Date range parameters for querying historical data. */
export interface DateRange {
  /** Start date (inclusive) in YYYY-MM-DD format. */
  readonly startDate: string;
  /** End date (inclusive) in YYYY-MM-DD format. */
  readonly endDate: string;
}

/** Computed average production statistics for a specified time period. */
export interface AverageResult {
  /** Type of averaging period used for calculation. */
  readonly period: "daily" | "weekly" | "monthly";
  /** Arithmetic mean of egg counts over the period. */
  readonly average: number;
  /** Sum of all egg counts in the calculation window. */
  readonly total: number;
  /** Number of days with recorded data (missing days excluded). */
  readonly daysWithRecords: number;
  /** First date included in the calculation. */
  readonly startDate: string;
  /** Last date included in the calculation. */
  readonly endDate: string;
  /** Identifier for the specific coop/breed combination, or "all" for aggregate. */
  readonly groupKey: string;
}

/** Detected anomaly indicating significant production decline. */
export interface ProductionDrop {
  /** Date when the drop was detected (analysis date). */
  readonly detectedAt: string;
  /** Coop identifier associated with the drop. */
  readonly coopId: string;
  /** Breed identifier associated with the drop. */
  readonly breed: string;
  /** Historical average before the drop (baseline). */
  readonly baselineAverage: number;
  /** Recent average or specific low count triggering the alert. */
  readonly currentAverage: number;
  /** Percentage decrease from baseline (0-100). */
  readonly dropPercentage: number;
  /** Classification of severity based on configured thresholds. */
  readonly severity: "minor" | "moderate" | "severe";
  /** Number of consecutive days of reduced production observed. */
  readonly consecutiveLowDays: number;
}

/** Seasonal trend analysis output for production patterns. */
export interface SeasonalTrend {
  /** Meteorological season analyzed. */
  readonly season: "spring" | "summer" | "autumn" | "winter";
  /** Calendar year of the analysis. */
  readonly year: number;
  /** Average eggs per day during this season. */
  readonly averageDailyProduction: number;
  /** Direction of trend compared to previous season. */
  readonly trendDirection: "increasing" | "decreasing" | "stable";
  /** Statistical confidence (0.0 to 1.0) in the trend detection. */
  readonly confidenceScore: number;
  /** Total eggs produced during the season. */
  readonly totalProduction: number;
  /** Number of days with records in this season. */
  readonly daysRecorded: number;
}

/** Global configuration settings for the egg tracker application. */
export interface TrackerConfig {
  /** Absolute path to directory for JSON data storage. */
  readonly dataDir: string;
  /** Whether to automatically persist changes to disk. */
  readonly autoSave: boolean;
  /** Percentage threshold (1-100) to trigger production drop alerts. */
  readonly dropThresholdPercent: number;
  /** Number of days to analyze for trend detection (minimum 7). */
  readonly trendWindowDays: number;
  /** Default date format for display (ISO 8601 recommended). */
  readonly dateFormat: string;
}

/** Branded type for coop identifiers to prevent string mixing. */
export type CoopId = string & { readonly __brand: "CoopId" };

/** Branded type for breed identifiers to prevent string mixing. */
export type BreedId = string & { readonly __brand: "BreedId" };

/** Union type representing valid aggregation levels for reporting. */
export type AggregationLevel = "day" | "week" | "month" | "year" | "coop" | "breed";

/** Result type for batch operations indicating partial success/failure. */
export interface BatchResult<T> {
  /** Successfully processed items. */
  readonly successful: readonly T[];
  /** Failed items with error descriptions. */
  readonly failed: ReadonlyArray<{ readonly item: T; readonly error: string }>;
  /** Total count of attempted operations. */
  readonly totalAttempted: number;
}