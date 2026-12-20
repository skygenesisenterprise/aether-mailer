import { type TtlCache } from "../docker/disk-usage-cache.js";
export interface RedisTtlCacheOptions {
    /** Namespace used to prefix the Redis keys (keeps caches isolated). */
    namespace: string;
    /** How long a resolved value stays fresh, in milliseconds. */
    ttlMs: number;
    /** Clock source for the in-process cache, defaults to `Date.now`. */
    now?: () => number;
}
/**
 * A {@link TtlCache} backed by Redis.
 *
 * The in-process cache is always kept as a first-level cache and as a fallback
 * when Redis is not configured (or momentarily unreachable); Redis extends it
 * across processes and restarts, so an expensive value computed once — e.g.
 * `docker system df` — is shared by every app instance instead of being
 * recomputed per process.
 */
export declare const createRedisTtlCache: <T>({ namespace, ttlMs, now, }: RedisTtlCacheOptions) => TtlCache<T>;
