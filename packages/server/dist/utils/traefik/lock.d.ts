export interface TraefikLockHandle {
    key: string;
    token: string;
    /** Throws when the distributed lease is no longer owned by this process. */
    assertOwned: () => Promise<void>;
}
export interface TraefikLockOptions {
    serverId?: string | null;
    /** Resource identity, e.g. `file:appName`, `middleware`, `certificate:name`. */
    resource: string;
    timeoutMs?: number;
    ttlMs?: number;
}
export declare const withTraefikLock: <T>(options: TraefikLockOptions, fn: (lock: TraefikLockHandle) => Promise<T>) => Promise<T>;
