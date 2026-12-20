/**
 * Fixed-window rate limiter.
 *
 * Redis is used when it is configured so the budget is shared by every app
 * instance; without Redis the limiter falls back to an in-process window, which
 * is enough for a single-container install (the deployment shape the public
 * ingest endpoint targets) and degrades to "best effort" rather than "no limit"
 * on multi-instance installs.
 *
 * A fixed window is deliberate: the ingest endpoint only needs to stop abusive
 * floods, and a counter with a TTL costs one Redis round-trip per batch.
 */
export interface RateLimitOptions {
    /** Allowed consumptions per window. */
    limit: number;
    windowSeconds: number;
}
export interface RateLimitResult {
    allowed: boolean;
    limit: number;
    remaining: number;
    /** Seconds to wait before retrying, `0` when the request was allowed. */
    retryAfterSeconds: number;
}
export interface RateLimiter {
    consume(key: string, options: RateLimitOptions): Promise<RateLimitResult>;
}
export declare const createRateLimiter: (options: {
    /** Prefix isolating this limiter's counters. */
    namespace: string;
    now?: () => number;
}) => RateLimiter;
/** Shared limiter for the public audience ingest endpoint. */
export declare const audienceIngestRateLimiter: RateLimiter;
/** Default budget for one identified site: 240 batches per minute. */
export declare const AUDIENCE_INGEST_LIMIT = 240;
export declare const AUDIENCE_INGEST_WINDOW_SECONDS = 60;
/**
 * Budget for one visitor address, applied on top of the per-site budget so a
 * single abusive client cannot exhaust the site's quota.
 */
export declare const AUDIENCE_INGEST_PER_CLIENT_LIMIT = 60;
