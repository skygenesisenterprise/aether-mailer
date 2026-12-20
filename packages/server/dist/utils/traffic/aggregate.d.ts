import type { TrafficStatusClass } from "../../db/schema/traffic.js";
import { type TrafficHttpEvent } from "./parse.js";
/**
 * Aggregation primitives for HTTP observability.
 *
 * The pipeline never stores a request. An event is folded into the
 * `(bucket × route × status class)` row that already exists, and latency is
 * accumulated in a fixed-bin histogram. Percentiles are therefore computed from
 * the histogram bounds: a p95 is reported as the upper bound of the bin that
 * crosses 95 % of the samples, which is an *approximation* the API labels as
 * such, rather than an exact number the stored data cannot produce.
 */
/** Upper bounds (ms) of the latency histogram bins, plus one overflow bin. */
export declare const LATENCY_BUCKET_BOUNDS_MS: readonly [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
/** Number of bins actually stored: one per bound plus the overflow bin. */
export declare const LATENCY_BUCKET_COUNT: number;
export declare const emptyLatencyHistogram: () => number[];
/** Index of the bin a duration belongs to (last bin collects the overflow). */
export declare const latencyBucketIndex: (durationMs: number) => number;
/** Add one sample to a histogram (returns the same array for convenience). */
export declare const addLatencySample: (histogram: number[], durationMs: number) => number[];
export declare const mergeHistograms: (histograms: ReadonlyArray<number[] | null | undefined>) => number[];
export declare const histogramTotal: (histogram: number[] | null | undefined) => number;
/**
 * Approximate percentile from a histogram.
 *
 * Returns `null` when the histogram holds no sample — the caller renders
 * "données insuffisantes" instead of a fake zero.
 */
export declare const percentileFromHistogram: (histogram: number[] | null | undefined, percentile: number) => number | null;
/** One aggregated HTTP row, matching `trafficHttpAggregates`. */
export interface HttpAggregateRow {
    bucketStart: Date;
    bucketSeconds: number;
    route: string;
    statusClass: TrafficStatusClass;
    requests: number;
    bytesIn: number;
    bytesOut: number;
    latencyCount: number;
    latencyMsSum: number;
    latencyMsMax: number;
    latencyBuckets: number[];
}
/** Identity used to merge two events into the same aggregate row. */
export declare const httpAggregateKey: (event: TrafficHttpEvent, bucketSeconds: number) => string;
/**
 * Fold a batch of normalised events into aggregate rows.
 *
 * The input order does not matter and the output is keyed by
 * `(bucket, route, status class)`, which is exactly the unique index of the
 * aggregate table: the caller can therefore upsert the rows idempotently, and
 * re-running a collector over the same window changes nothing.
 */
export declare const aggregateHttpEvents: (events: readonly TrafficHttpEvent[], options?: {
    bucketSeconds?: number;
}) => HttpAggregateRow[];
export interface ErrorRateInput {
    requests: number;
    /** Requests answered with a 4xx or 5xx status. */
    errors: number;
}
/**
 * Error rate as a percentage.
 *
 * Returns `null` when no request was recorded, so the caller can distinguish
 * "0 % of nothing" from a genuine zero error rate.
 */
export declare const errorRateOf: ({ requests, errors, }: ErrorRateInput) => number | null;
/** Percentage change between two values, `null` when the base is unusable. */
export declare const changeRateOf: (current: number, previous: number) => number | null;
