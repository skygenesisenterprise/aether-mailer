import type { DnsClient } from "../utils/dns/types.js";
/**
 * Cloudflare-side DNS bootstrap for Aether Mailer Cloud hostnames (issue https://github.com/skygenesisenterprise/aether-mailer/issues/113 §2).
 *
 * Ownership and uniqueness stay in the `cloud_domain` ledger; Cloudflare is
 * only the resolution layer. A single wildcard record (`*.aether-mailer.app`) is
 * enough for every generated hostname, so deployments never create DNS records
 * per tenant and the zone does not become an ownership database.
 *
 * Configuration is central and optional:
 * - `CLOUDFLARE_API_TOKEN` (required to enable)
 * - `AETHER_MAILER_CLOUD_DNS_ZONE_ID` (optional; resolved from the zone list)
 * - `AETHER_MAILER_CLOUD_INGRESS_TARGET` (A/AAAA IP or CNAME target of the ingress)
 * - `AETHER_MAILER_CLOUD_DNS_PROXIED` (defaults to `true`, Cloudflare terminates TLS)
 */
export declare const CLOUDFLARE_TOKEN_ENV = "CLOUDFLARE_API_TOKEN";
export declare const CLOUD_DNS_ZONE_ENV = "AETHER_MAILER_CLOUD_DNS_ZONE_ID";
export declare const CLOUD_DNS_TARGET_ENV = "AETHER_MAILER_CLOUD_INGRESS_TARGET";
export declare const CLOUD_DNS_PROXIED_ENV = "AETHER_MAILER_CLOUD_DNS_PROXIED";
export interface CloudDnsConfig {
    apiToken: string;
    zoneId: string | null;
    target: string;
    proxied: boolean;
}
export interface CloudDnsResult {
    status: "ready" | "skipped";
    zoneId?: string;
    recordId?: string;
    reason?: string;
}
/** Test-only hook: clears the in-memory wildcard cache. */
export declare const resetCloudDnsCache: () => void;
export declare const getCloudDnsConfig: (env?: Record<string, string | undefined>) => CloudDnsConfig | null;
/** Longest matching zone for a hostname (`a.b.aether-mailer.app` → `aether-mailer.app`). */
export declare const selectZoneId: (zones: {
    id: string;
    name: string;
}[], base: string) => string | null;
export declare const ensureCloudWildcardRecord: ({ base, env, force, now, client, }: {
    base: string | null;
    env?: Record<string, string | undefined>;
    force?: boolean;
    now?: number;
    client?: Pick<DnsClient, "listZones" | "upsertRecord">;
}) => Promise<CloudDnsResult>;
