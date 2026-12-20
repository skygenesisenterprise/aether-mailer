import type { DnsProviderConfig, DnsRecordType } from "../../db/schema/index.js";
export interface DnsZone {
    id: string;
    name: string;
}
export interface DnsRecordInput {
    zoneId: string;
    type: DnsRecordType;
    name: string;
    content: string;
    ttl?: number;
    proxied?: boolean;
    comment?: string;
    tags?: string[];
}
export interface DnsRecord {
    id: string;
    type: string;
    name: string;
    content: string;
    ttl: number;
    proxied?: boolean;
    /** Free-form note attached to the record, when the provider supports it. */
    comment?: string;
    /** Labels used to group records, when the provider supports them. */
    tags?: string[];
}
export interface DnsClient<C extends DnsProviderConfig = DnsProviderConfig> {
    /** Append a distinct TXT value. Never emulate this with an RRset upsert. */
    appendTxt?(config: C, zoneId: string, name: string, value: string): Promise<string>;
    removeTxtValue?(config: C, zoneId: string, name: string, value: string): Promise<void>;
    listZones(config: C): Promise<DnsZone[]>;
    listRecords(config: C, zoneId: string): Promise<DnsRecord[]>;
    upsertRecord(config: C, record: DnsRecordInput): Promise<{
        id: string;
    }>;
    updateRecord(config: C, zoneId: string, recordId: string, record: Omit<DnsRecordInput, "zoneId">): Promise<{
        id: string;
    }>;
    deleteRecord(config: C, zoneId: string, recordId: string): Promise<void>;
    testConnection(config: C): Promise<void>;
}
/**
 * Providers fall into three categories. The UI groups providers by them and
 * the rest of Aether Mailer never has to know which concrete product sits behind an
 * adapter.
 */
export type DnsProviderCategory = "managed" | "self-hosted" | "internal";
/**
 * Capability matrix exposed to the UI so each connected provider can show what
 * it actually supports. Providers are not required to implement every entry:
 * unsupported capabilities are reported as `false` rather than failing.
 */
export declare const dnsCapabilities: readonly ["zones", "a", "aaaa", "cname", "mx", "txt", "ns", "srv", "caa", "ptr", "wildcard", "recordCrud", "dns01", "healthChecks", "automaticSync"];
export type DnsCapability = (typeof dnsCapabilities)[number];
export type DnsCapabilityMatrix = Record<DnsCapability, boolean>;
export declare const dnsCapabilityLabels: Record<DnsCapability, string>;
/** Every capability disabled — used as the safe default for unknown adapters. */
export declare const noDnsCapabilities: DnsCapabilityMatrix;
/** Every capability enabled — used by adapters that manage records natively. */
export declare const fullDnsCapabilities: DnsCapabilityMatrix;
export declare const dnsProviderCategory: Record<DnsProviderConfig["providerType"], DnsProviderCategory>;
export type DnsProviderHealthStatus = "connected" | "degraded" | "unreachable" | "misconfigured";
export interface DnsProviderHealth {
    status: DnsProviderHealthStatus;
    checkedAt: string;
    /** Round-trip time of the health probe, when one could be measured. */
    latencyMs: number | null;
    message?: string;
    zoneCount?: number;
}
export declare const DNS_REQUEST_TIMEOUT_MS = 15000;
export declare const dnsFetch: (url: string, init?: RequestInit) => Promise<Response>;
