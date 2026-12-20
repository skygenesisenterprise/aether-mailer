/**
 * Small shared client for the JSON HTTP APIs most managed providers expose.
 * Centralising error handling keeps every adapter's failures uniform and
 * ensures provider error text never leaks credentials.
 */
export interface DnsHttpOptions {
    baseUrl: string;
    headers?: Record<string, string>;
}
export declare class DnsHttpError extends Error {
    readonly provider: string;
    readonly path: string;
    readonly status: number;
    constructor(provider: string, path: string, status: number, detail?: string);
}
export declare const createDnsHttp: (provider: string, options: DnsHttpOptions) => {
    get: <T>(path: string) => Promise<T>;
    post: <T>(path: string, body: unknown) => Promise<T>;
    put: <T>(path: string, body: unknown) => Promise<T>;
    patch: <T>(path: string, body: unknown) => Promise<T>;
    delete: <T = void>(path: string) => Promise<T>;
};
export declare const stripTrailingDot: (name: string) => string;
export declare const ensureTrailingDot: (name: string) => string;
export declare const buildRecordId: (type: string, name: string) => string;
export declare const parseRecordId: (provider: string, id: string) => {
    type: string;
    name: string;
};
/** The subdomain part of a name relative to its zone, with "" for the apex. */
export declare const toSubdomain: (name: string, zone: string) => string;
/** Rebuilds an absolute name from a provider's zone-relative value. */
export declare const toFqdn: (subdomain: string, zone: string) => string;
export declare const quoteTxt: (value: string) => string;
export declare const unquoteTxt: (value: string) => string;
/** Formats `priority value` pairs (MX) from a single inline content string. */
export declare const parsePriorityValue: (value: string, fallbackPriority?: number) => {
    priority: number;
    value: string;
};
export declare const formatPriorityValue: (priority: number | undefined, value: string) => string;
