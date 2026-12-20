import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { getRedis, isRedisEnabled } from "../redis/index.js";
/**
 * Resource-scoped synchronization for Traefik configuration reconciliation.
 *
 * The lock protects the complete read-modify-validate-write-observe lifecycle.
 * Redis provides cross-replica exclusion when configured, with a unique owner
 * token, lease renewal and conditional release. If Redis is configured but
 * unavailable the operation fails with a retryable error; it never silently
 * falls back to an in-process mutex in multi-instance mode. A local mutex is
 * used only when no Redis URL is configured (single-instance mode).
 */
const held = new AsyncLocalStorage();
const localMutexes = new Map();
const acquireLocal = async (key, timeoutMs) => {
    let mutex = localMutexes.get(key);
    if (!mutex) {
        mutex = { locked: false, waiters: [] };
        localMutexes.set(key, mutex);
    }
    const entry = mutex;
    const makeRelease = () => {
        let released = false;
        return () => {
            if (released)
                return;
            released = true;
            const next = entry.waiters.shift();
            if (next) {
                clearTimeout(next.timer);
                next.resolve(makeRelease());
                return;
            }
            entry.locked = false;
            if (entry.waiters.length === 0 && localMutexes.get(key) === entry) {
                localMutexes.delete(key);
            }
        };
    };
    if (!entry.locked) {
        entry.locked = true;
        return makeRelease();
    }
    return await new Promise((resolve, reject) => {
        // A timed-out waiter only removes itself. It must never release or
        // delete the synchronization state that protects the active holder.
        const waiter = {
            resolve,
            reject,
            timer: setTimeout(() => {
                const index = entry.waiters.indexOf(waiter);
                if (index >= 0)
                    entry.waiters.splice(index, 1);
                reject(new Error(`TRAEFIK_LOCK_TIMEOUT:${key}`));
            }, Math.max(0, timeoutMs)),
        };
        entry.waiters.push(waiter);
    });
};
const redisKey = (options) => `aether-mailer:traefik:${options.serverId ?? "local"}:${options.resource}`;
const acquireRedis = async (key, token, ttlMs, timeoutMs) => {
    const redis = getRedis();
    if (!redis)
        throw new Error("TRAEFIK_LOCK_UNAVAILABLE");
    const deadline = Date.now() + timeoutMs;
    for (;;) {
        try {
            const result = await redis.set(key, token, "PX", ttlMs, "NX");
            if (result === "OK")
                return;
        }
        catch {
            throw new Error("TRAEFIK_LOCK_UNAVAILABLE");
        }
        if (Date.now() >= deadline)
            throw new Error(`TRAEFIK_LOCK_TIMEOUT:${key}`);
        await new Promise((resolve) => setTimeout(resolve, 50 + Math.floor(Math.random() * 50)));
    }
};
const assertRedisOwned = async (key, token) => {
    const redis = getRedis();
    if (!redis)
        return false;
    try {
        const value = await redis.get(key);
        return value === token;
    }
    catch {
        return false;
    }
};
const releaseRedis = async (key, token) => {
    const redis = getRedis();
    if (!redis)
        return;
    try {
        await redis.eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end", 1, key, token);
    }
    catch {
        // Lock expires by TTL; release failure must not hide the operation result.
    }
};
const startRenewal = (key, token, ttlMs, onLost) => {
    const redis = getRedis();
    const interval = setInterval(() => {
        if (!redis) {
            onLost();
            return;
        }
        void redis
            .eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('pexpire', KEYS[1], ARGV[2]) else return 0 end", 1, key, token, ttlMs)
            .then((result) => {
            if (Number(result) !== 1)
                onLost();
        })
            .catch(() => {
            // A transient renewal error is retried on the next tick. The
            // operation still checks ownership before committing.
        });
    }, Math.max(100, Math.floor(ttlMs / 3)));
    interval.unref?.();
    return interval;
};
export const withTraefikLock = async (options, fn) => {
    const key = redisKey(options);
    const context = held.getStore();
    const existing = context?.get(key);
    if (existing)
        return fn(existing);
    const timeoutMs = options.timeoutMs ?? 10_000;
    const ttlMs = options.ttlMs ?? 30_000;
    const token = randomUUID();
    const nextContext = new Map(context);
    const run = async () => {
        if (!isRedisEnabled()) {
            const release = await acquireLocal(key, timeoutMs);
            const handle = {
                key,
                token,
                assertOwned: async () => undefined,
            };
            try {
                nextContext.set(key, handle);
                return await fn(handle);
            }
            finally {
                release();
            }
        }
        await acquireRedis(key, token, ttlMs, timeoutMs);
        let lost = false;
        const renewal = startRenewal(key, token, ttlMs, () => {
            lost = true;
        });
        const handle = {
            key,
            token,
            assertOwned: async () => {
                if (lost || !(await assertRedisOwned(key, token))) {
                    lost = true;
                    throw new Error("TRAEFIK_LOCK_LOST");
                }
            },
        };
        try {
            nextContext.set(key, handle);
            const result = await fn(handle);
            if (lost)
                throw new Error("TRAEFIK_LOCK_LOST");
            return result;
        }
        finally {
            clearInterval(renewal);
            if (!lost)
                await releaseRedis(key, token);
        }
    };
    return held.run(nextContext, run);
};
