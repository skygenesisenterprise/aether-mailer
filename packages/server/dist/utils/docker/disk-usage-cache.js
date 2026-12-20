export const createTtlCache = ({ ttlMs, now = Date.now, }) => {
    const entries = new Map();
    const inFlight = new Map();
    return {
        has(key) {
            const entry = entries.get(key);
            return !!entry && entry.expiresAt > now();
        },
        get(key, loader) {
            const entry = entries.get(key);
            if (entry && entry.expiresAt > now()) {
                return Promise.resolve(entry.value);
            }
            const pending = inFlight.get(key);
            if (pending) {
                return pending;
            }
            const request = loader()
                .then((value) => {
                entries.set(key, { value, expiresAt: now() + ttlMs });
                return value;
            })
                .finally(() => {
                // Always release the slot so a failed load can be retried.
                inFlight.delete(key);
            });
            inFlight.set(key, request);
            return request;
        },
        invalidate(key) {
            if (key === undefined) {
                entries.clear();
                return;
            }
            entries.delete(key);
        },
    };
};
