/**
 * Resolves the origins Better Auth accepts.
 *
 * Better Auth only reads its `trustedOrigins` option: it does not consume
 * `BETTER_AUTH_TRUSTED_ORIGINS` by itself, even though Aether Mailer documents and
 * exports that variable (see `.env.example` and `docker-compose.yml`). The
 * helpers below parse it and merge it with the origins discovered at runtime so
 * a dashboard reached through `localhost`, a LAN address or a public domain can
 * always sign in, call tRPC and complete the auth callbacks.
 */
/** Minimal environment shape, so the helpers stay testable without `process`. */
export type TrustedOriginEnv = Record<string, string | undefined>;
/** Minimal request shape: native `Request` and `{ headers }` both match. */
export interface TrustedOriginRequest {
    headers?: {
        get(name: string): string | null;
    } | null;
}
export interface TrustedOriginsInput {
    /** Request currently being authenticated, when Better Auth provides one. */
    request?: TrustedOriginRequest | null;
    /** Origins saved by the owner (`user.trustedOrigins`). */
    storedOrigins?: readonly string[] | null;
    /** Web server settings (`webServerSettings` row). */
    serverIp?: string | null;
    host?: string | null;
    https?: boolean | null;
    /** Extra origins a caller already knows about (e.g. the auth base URL). */
    extraOrigins?: readonly string[] | null;
    /**
     * Include loopback and local interface addresses. Enabled for self-hosted
     * instances, where the dashboard may be opened from the machine itself or
     * another device on the same network.
     */
    includeLocalDefaults?: boolean;
    env?: TrustedOriginEnv;
}
/**
 * Splits a comma/space separated origin list. Wildcards (`*.example.com`,
 * `https://*.example.com`) are kept as-is: Better Auth supports them.
 */
export declare const splitTrustedOriginList: (value?: string | null) => string[];
/**
 * Origins explicitly listed in `BETTER_AUTH_TRUSTED_ORIGINS`.
 *
 * This is the documented escape hatch when the instance is reached through an
 * address that cannot be inferred from a request (reverse proxy, tunnel,
 * Tailscale, a fixed public IP, ...).
 */
export declare const getEnvTrustedOrigins: (env?: TrustedOriginEnv) => string[];
/** The configured auth base URL is an origin in its own right. */
export declare const getAuthUrlTrustedOrigins: (env?: TrustedOriginEnv) => string[];
/**
 * Loopback and local interface origins. Makes the dashboard reachable from
 * `localhost`, `127.0.0.1`, `[::1]` and any address the host owns (LAN, VPN)
 * without having to list every one in the environment.
 */
export declare const getLocalTrustedOrigins: (env?: TrustedOriginEnv) => string[];
/** Origins implied by the request the browser actually made. */
export declare const getRequestTrustedOrigins: (request?: TrustedOriginRequest | null, env?: TrustedOriginEnv) => string[];
/**
 * Merges every source of trust into the single list Better Auth expects.
 * Deduplication keeps the list small (it is rebuilt on every auth request).
 */
export declare const buildTrustedOrigins: (input?: TrustedOriginsInput) => string[];
/**
 * Better Auth passes the `Request` itself to `trustedOrigins`, while internal
 * callers may pass `{ request }`. Accept both shapes.
 */
export declare const coerceTrustedOriginRequest: (input?: Request | TrustedOriginRequest | {
    request?: TrustedOriginRequest;
}) => TrustedOriginRequest | null;
