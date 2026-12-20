export declare function checkpoint<T>(id: string): Promise<T | undefined>;
export declare function saveCheckpoint(id: string, value?: unknown): Promise<void>;
/** List durable checkpoint ids by prefix (used to clean up isolated receipts). */
export declare function listCheckpointIds(prefix: string): Promise<string[]>;
export interface AcmeLease {
    id: string;
    ownerToken: string;
    expiresAt: number;
}
export declare function acquireLease(id: string, ttlMs: number, now?: number, ownerToken?: `${string}-${string}-${string}-${string}-${string}`): Promise<AcmeLease | null>;
export declare function renewLease(id: string, ownerToken: string, ttlMs: number, now?: number): Promise<boolean>;
export declare function assertLeaseOwnership(id: string, ownerToken: string, now?: number): Promise<boolean>;
/** Release only when the caller still owns the lease token. */
export declare function releaseLease(id: string, ownerToken: string): Promise<boolean>;
