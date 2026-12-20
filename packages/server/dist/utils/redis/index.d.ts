import { Redis } from "ioredis";
/** Whether a Redis connection is configured for this instance. */
export declare const isRedisEnabled: () => boolean;
/**
 * Lazily create (and memoise) the shared Redis client.
 *
 * Returns `null` when `REDIS_URL` is unset, so callers can treat a missing
 * Redis as "feature disabled" rather than an error. BullMQ also uses this
 * connection, so `maxRetriesPerRequest` is disabled as BullMQ requires.
 */
export declare const getRedis: () => Redis | null;
export declare const closeRedis: () => Promise<void>;
