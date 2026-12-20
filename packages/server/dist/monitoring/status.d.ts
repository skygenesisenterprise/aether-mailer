/**
 * Shared monitoring semantics for resource utilization.
 *
 * This module is intentionally free of any UI or framework dependency so the
 * same status/threshold model can be consumed by the dashboard, server list,
 * notifications, webhooks, desktop, mobile or the CLI.
 *
 * Percentages only make sense for capacity metrics (CPU, memory, disk). I/O
 * metrics such as network and block I/O describe throughput, not capacity, and
 * must not be forced into this model unless a real capacity is known.
 */
export type MetricStatus = "normal" | "warning" | "critical";
export interface MetricThresholds {
    warning: number;
    critical: number;
}
export type MetricKind = "cpu" | "memory" | "disk";
export type MetricThresholdConfig = Record<MetricKind, MetricThresholds>;
/**
 * Default thresholds used when no metric-specific or user configuration
 * exists. Kept in one place so components never hardcode their own values.
 */
export declare const DEFAULT_THRESHOLDS: MetricThresholds;
export declare const DEFAULT_METRIC_THRESHOLDS: MetricThresholdConfig;
export interface MetricUsage {
    used: number;
    total: number;
    percentage: number;
    status: MetricStatus;
}
/**
 * Clamp a percentage into the `[0, 100]` range so progress values can never be
 * invalid. Non-numeric input resolves to `0`.
 */
export declare const clampPercentage: (value: unknown) => number;
/**
 * Compute a utilization percentage from used/total values. A zero (or invalid)
 * total yields `0` instead of `Infinity`/`NaN`.
 */
export declare const getUsagePercentage: (used: unknown, total: unknown) => number;
export declare const normalizeThresholds: (thresholds?: Partial<MetricThresholds> | null) => MetricThresholds;
/**
 * Resolve the thresholds for a metric, merging metric-specific overrides on top
 * of the centralized defaults. This is the extension point for future
 * persistent settings (e.g. `webServerSettings.metricsConfig`).
 */
export declare const getThresholdsForMetric: (kind: MetricKind, config?: Partial<Record<MetricKind, Partial<MetricThresholds>>> | null) => MetricThresholds;
/**
 * Single source of truth for turning a percentage and thresholds into a
 * semantic status:
 *
 * - `percentage < warning`            -> normal
 * - `percentage >= warning < critical` -> warning
 * - `percentage >= critical`          -> critical
 *
 * Invalid (non-finite) percentages are treated as `normal` so missing data
 * never raises a false alarm. Values above 100 correctly report `critical`.
 */
export declare const getMetricStatus: (percentage: unknown, thresholds?: Partial<MetricThresholds>) => MetricStatus;
/**
 * Build a normalized capacity metric. When `percentage` is omitted it is
 * derived from `used`/`total` (used for memory and disk); CPU passes its own
 * percentage and leaves `total` at `0`.
 */
export declare const createMetricUsage: ({ used, total, percentage, kind, thresholds, }: {
    used: unknown;
    total?: unknown;
    percentage?: number;
    kind?: MetricKind;
    thresholds?: Partial<MetricThresholds> | null;
}) => MetricUsage;
