import { type apiCreateDnsProvider, type DnsProviderConfig, dnsProvider } from "../db/schema/index.js";
import type { DnsRecordInput } from "../utils/dns/index.js";
import { getDnsCapabilities, getDnsProviderCategory } from "../utils/dns/index.js";
import type { z } from "zod";
export type DnsProvider = typeof dnsProvider.$inferSelect;
export declare const DNS_SECRET_MASK = "********";
export declare const maskDnsProviderConfig: (config: DnsProviderConfig) => DnsProviderConfig;
export declare const mergeDnsProviderConfig: (incoming: DnsProviderConfig, existing: DnsProviderConfig) => DnsProviderConfig;
export declare const createDnsProvider: (input: z.infer<typeof apiCreateDnsProvider>, organizationId: string) => Promise<{
    config: {
        providerType: "cloudflare";
        apiToken: string;
    } | {
        providerType: "route53";
        accessKeyId: string;
        secretAccessKey: string;
    } | {
        providerType: "porkbun";
        apiKey: string;
        secretApiKey: string;
    } | {
        providerType: "infomaniak";
        apiToken: string;
    } | {
        providerType: "ovh";
        endpoint: "kimsufi-ca" | "kimsufi-eu" | "ovh-ca" | "ovh-eu" | "ovh-us" | "soyoustart-ca" | "soyoustart-eu";
        applicationKey: string;
        applicationSecret: string;
        consumerKey: string;
    } | {
        providerType: "hetzner";
        apiToken: string;
    } | {
        providerType: "digitalocean";
        apiToken: string;
    } | {
        providerType: "gandi";
        apiKey: string;
        sharingId?: string | undefined;
    } | {
        providerType: "vultr";
        apiKey: string;
    } | {
        providerType: "linode";
        apiToken: string;
    } | {
        providerType: "desec";
        apiToken: string;
    } | {
        providerType: "bunny";
        apiKey: string;
    } | {
        providerType: "ns1";
        apiKey: string;
    } | {
        providerType: "godaddy";
        apiKey: string;
        apiSecret: string;
        shopperId?: string | undefined;
    } | {
        providerType: "namecheap";
        apiUser: string;
        apiKey: string;
        userName: string;
        clientIp: string;
    } | {
        providerType: "cloudns";
        authId: string;
        authPassword: string;
        subAuthId?: string | undefined;
    } | {
        providerType: "powerdns";
        apiUrl: string;
        apiKey: string;
        serverId: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "bind";
        serverId: string;
        serverAddress: string;
        port: number;
        tsigKeyName: string;
        tsigAlgorithm: "hmac-md5" | "hmac-sha1" | "hmac-sha224" | "hmac-sha256" | "hmac-sha384" | "hmac-sha512";
        tsigSecret: string;
        zones: string[];
    } | {
        providerType: "technitium";
        apiUrl: string;
        apiToken: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "coredns";
        etcdEndpoints: string;
        username?: string | undefined;
        password?: string | undefined;
        zones: string[];
        tlsSkipVerify: boolean;
    } | {
        providerType: "unbound";
        serverId: string;
        configPath: string;
        zones: string[];
    } | {
        providerType: "custom";
        baseUrl: string;
        apiToken: string;
        zones: string[];
        allowInsecureTls: boolean;
    } | {
        providerType: "aether-mailer-internal";
        defaultTtl: number;
    };
    createdAt: string;
    dnsProviderId: string;
    name: string;
    organizationId: string;
    providerType: "bind" | "bunny" | "cloudflare" | "cloudns" | "coredns" | "custom" | "desec" | "digitalocean" | "gandi" | "godaddy" | "hetzner" | "infomaniak" | "linode" | "namecheap" | "aether-mailer-internal" | "ns1" | "ovh" | "porkbun" | "powerdns" | "route53" | "technitium" | "unbound" | "vultr";
}>;
export declare const findDnsProviderById: (dnsProviderId: string) => Promise<{
    config: {
        providerType: "cloudflare";
        apiToken: string;
    } | {
        providerType: "route53";
        accessKeyId: string;
        secretAccessKey: string;
    } | {
        providerType: "porkbun";
        apiKey: string;
        secretApiKey: string;
    } | {
        providerType: "infomaniak";
        apiToken: string;
    } | {
        providerType: "ovh";
        endpoint: "kimsufi-ca" | "kimsufi-eu" | "ovh-ca" | "ovh-eu" | "ovh-us" | "soyoustart-ca" | "soyoustart-eu";
        applicationKey: string;
        applicationSecret: string;
        consumerKey: string;
    } | {
        providerType: "hetzner";
        apiToken: string;
    } | {
        providerType: "digitalocean";
        apiToken: string;
    } | {
        providerType: "gandi";
        apiKey: string;
        sharingId?: string | undefined;
    } | {
        providerType: "vultr";
        apiKey: string;
    } | {
        providerType: "linode";
        apiToken: string;
    } | {
        providerType: "desec";
        apiToken: string;
    } | {
        providerType: "bunny";
        apiKey: string;
    } | {
        providerType: "ns1";
        apiKey: string;
    } | {
        providerType: "godaddy";
        apiKey: string;
        apiSecret: string;
        shopperId?: string | undefined;
    } | {
        providerType: "namecheap";
        apiUser: string;
        apiKey: string;
        userName: string;
        clientIp: string;
    } | {
        providerType: "cloudns";
        authId: string;
        authPassword: string;
        subAuthId?: string | undefined;
    } | {
        providerType: "powerdns";
        apiUrl: string;
        apiKey: string;
        serverId: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "bind";
        serverId: string;
        serverAddress: string;
        port: number;
        tsigKeyName: string;
        tsigAlgorithm: "hmac-md5" | "hmac-sha1" | "hmac-sha224" | "hmac-sha256" | "hmac-sha384" | "hmac-sha512";
        tsigSecret: string;
        zones: string[];
    } | {
        providerType: "technitium";
        apiUrl: string;
        apiToken: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "coredns";
        etcdEndpoints: string;
        username?: string | undefined;
        password?: string | undefined;
        zones: string[];
        tlsSkipVerify: boolean;
    } | {
        providerType: "unbound";
        serverId: string;
        configPath: string;
        zones: string[];
    } | {
        providerType: "custom";
        baseUrl: string;
        apiToken: string;
        zones: string[];
        allowInsecureTls: boolean;
    } | {
        providerType: "aether-mailer-internal";
        defaultTtl: number;
    };
    createdAt: string;
    dnsProviderId: string;
    name: string;
    organizationId: string;
    providerType: "bind" | "bunny" | "cloudflare" | "cloudns" | "coredns" | "custom" | "desec" | "digitalocean" | "gandi" | "godaddy" | "hetzner" | "infomaniak" | "linode" | "namecheap" | "aether-mailer-internal" | "ns1" | "ovh" | "porkbun" | "powerdns" | "route53" | "technitium" | "unbound" | "vultr";
}>;
export declare const findDnsProviderInOrganization: (dnsProviderId: string, organizationId: string) => Promise<{
    config: {
        providerType: "cloudflare";
        apiToken: string;
    } | {
        providerType: "route53";
        accessKeyId: string;
        secretAccessKey: string;
    } | {
        providerType: "porkbun";
        apiKey: string;
        secretApiKey: string;
    } | {
        providerType: "infomaniak";
        apiToken: string;
    } | {
        providerType: "ovh";
        endpoint: "kimsufi-ca" | "kimsufi-eu" | "ovh-ca" | "ovh-eu" | "ovh-us" | "soyoustart-ca" | "soyoustart-eu";
        applicationKey: string;
        applicationSecret: string;
        consumerKey: string;
    } | {
        providerType: "hetzner";
        apiToken: string;
    } | {
        providerType: "digitalocean";
        apiToken: string;
    } | {
        providerType: "gandi";
        apiKey: string;
        sharingId?: string | undefined;
    } | {
        providerType: "vultr";
        apiKey: string;
    } | {
        providerType: "linode";
        apiToken: string;
    } | {
        providerType: "desec";
        apiToken: string;
    } | {
        providerType: "bunny";
        apiKey: string;
    } | {
        providerType: "ns1";
        apiKey: string;
    } | {
        providerType: "godaddy";
        apiKey: string;
        apiSecret: string;
        shopperId?: string | undefined;
    } | {
        providerType: "namecheap";
        apiUser: string;
        apiKey: string;
        userName: string;
        clientIp: string;
    } | {
        providerType: "cloudns";
        authId: string;
        authPassword: string;
        subAuthId?: string | undefined;
    } | {
        providerType: "powerdns";
        apiUrl: string;
        apiKey: string;
        serverId: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "bind";
        serverId: string;
        serverAddress: string;
        port: number;
        tsigKeyName: string;
        tsigAlgorithm: "hmac-md5" | "hmac-sha1" | "hmac-sha224" | "hmac-sha256" | "hmac-sha384" | "hmac-sha512";
        tsigSecret: string;
        zones: string[];
    } | {
        providerType: "technitium";
        apiUrl: string;
        apiToken: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "coredns";
        etcdEndpoints: string;
        username?: string | undefined;
        password?: string | undefined;
        zones: string[];
        tlsSkipVerify: boolean;
    } | {
        providerType: "unbound";
        serverId: string;
        configPath: string;
        zones: string[];
    } | {
        providerType: "custom";
        baseUrl: string;
        apiToken: string;
        zones: string[];
        allowInsecureTls: boolean;
    } | {
        providerType: "aether-mailer-internal";
        defaultTtl: number;
    };
    createdAt: string;
    dnsProviderId: string;
    name: string;
    organizationId: string;
    providerType: "bind" | "bunny" | "cloudflare" | "cloudns" | "coredns" | "custom" | "desec" | "digitalocean" | "gandi" | "godaddy" | "hetzner" | "infomaniak" | "linode" | "namecheap" | "aether-mailer-internal" | "ns1" | "ovh" | "porkbun" | "powerdns" | "route53" | "technitium" | "unbound" | "vultr";
}>;
export declare const findDnsProvidersByOrganizationId: (organizationId: string) => Promise<{
    config: {
        providerType: "cloudflare";
        apiToken: string;
    } | {
        providerType: "route53";
        accessKeyId: string;
        secretAccessKey: string;
    } | {
        providerType: "porkbun";
        apiKey: string;
        secretApiKey: string;
    } | {
        providerType: "infomaniak";
        apiToken: string;
    } | {
        providerType: "ovh";
        endpoint: "kimsufi-ca" | "kimsufi-eu" | "ovh-ca" | "ovh-eu" | "ovh-us" | "soyoustart-ca" | "soyoustart-eu";
        applicationKey: string;
        applicationSecret: string;
        consumerKey: string;
    } | {
        providerType: "hetzner";
        apiToken: string;
    } | {
        providerType: "digitalocean";
        apiToken: string;
    } | {
        providerType: "gandi";
        apiKey: string;
        sharingId?: string | undefined;
    } | {
        providerType: "vultr";
        apiKey: string;
    } | {
        providerType: "linode";
        apiToken: string;
    } | {
        providerType: "desec";
        apiToken: string;
    } | {
        providerType: "bunny";
        apiKey: string;
    } | {
        providerType: "ns1";
        apiKey: string;
    } | {
        providerType: "godaddy";
        apiKey: string;
        apiSecret: string;
        shopperId?: string | undefined;
    } | {
        providerType: "namecheap";
        apiUser: string;
        apiKey: string;
        userName: string;
        clientIp: string;
    } | {
        providerType: "cloudns";
        authId: string;
        authPassword: string;
        subAuthId?: string | undefined;
    } | {
        providerType: "powerdns";
        apiUrl: string;
        apiKey: string;
        serverId: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "bind";
        serverId: string;
        serverAddress: string;
        port: number;
        tsigKeyName: string;
        tsigAlgorithm: "hmac-md5" | "hmac-sha1" | "hmac-sha224" | "hmac-sha256" | "hmac-sha384" | "hmac-sha512";
        tsigSecret: string;
        zones: string[];
    } | {
        providerType: "technitium";
        apiUrl: string;
        apiToken: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "coredns";
        etcdEndpoints: string;
        username?: string | undefined;
        password?: string | undefined;
        zones: string[];
        tlsSkipVerify: boolean;
    } | {
        providerType: "unbound";
        serverId: string;
        configPath: string;
        zones: string[];
    } | {
        providerType: "custom";
        baseUrl: string;
        apiToken: string;
        zones: string[];
        allowInsecureTls: boolean;
    } | {
        providerType: "aether-mailer-internal";
        defaultTtl: number;
    };
    createdAt: string;
    dnsProviderId: string;
    name: string;
    organizationId: string;
    providerType: "bind" | "bunny" | "cloudflare" | "cloudns" | "coredns" | "custom" | "desec" | "digitalocean" | "gandi" | "godaddy" | "hetzner" | "infomaniak" | "linode" | "namecheap" | "aether-mailer-internal" | "ns1" | "ovh" | "porkbun" | "powerdns" | "route53" | "technitium" | "unbound" | "vultr";
}[]>;
export declare const updateDnsProvider: (dnsProviderId: string, name: string, config: DnsProviderConfig) => Promise<{
    dnsProviderId: string;
    name: string;
    providerType: "bind" | "bunny" | "cloudflare" | "cloudns" | "coredns" | "custom" | "desec" | "digitalocean" | "gandi" | "godaddy" | "hetzner" | "infomaniak" | "linode" | "namecheap" | "aether-mailer-internal" | "ns1" | "ovh" | "porkbun" | "powerdns" | "route53" | "technitium" | "unbound" | "vultr";
    config: {
        providerType: "cloudflare";
        apiToken: string;
    } | {
        providerType: "route53";
        accessKeyId: string;
        secretAccessKey: string;
    } | {
        providerType: "porkbun";
        apiKey: string;
        secretApiKey: string;
    } | {
        providerType: "infomaniak";
        apiToken: string;
    } | {
        providerType: "ovh";
        endpoint: "kimsufi-ca" | "kimsufi-eu" | "ovh-ca" | "ovh-eu" | "ovh-us" | "soyoustart-ca" | "soyoustart-eu";
        applicationKey: string;
        applicationSecret: string;
        consumerKey: string;
    } | {
        providerType: "hetzner";
        apiToken: string;
    } | {
        providerType: "digitalocean";
        apiToken: string;
    } | {
        providerType: "gandi";
        apiKey: string;
        sharingId?: string | undefined;
    } | {
        providerType: "vultr";
        apiKey: string;
    } | {
        providerType: "linode";
        apiToken: string;
    } | {
        providerType: "desec";
        apiToken: string;
    } | {
        providerType: "bunny";
        apiKey: string;
    } | {
        providerType: "ns1";
        apiKey: string;
    } | {
        providerType: "godaddy";
        apiKey: string;
        apiSecret: string;
        shopperId?: string | undefined;
    } | {
        providerType: "namecheap";
        apiUser: string;
        apiKey: string;
        userName: string;
        clientIp: string;
    } | {
        providerType: "cloudns";
        authId: string;
        authPassword: string;
        subAuthId?: string | undefined;
    } | {
        providerType: "powerdns";
        apiUrl: string;
        apiKey: string;
        serverId: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "bind";
        serverId: string;
        serverAddress: string;
        port: number;
        tsigKeyName: string;
        tsigAlgorithm: "hmac-md5" | "hmac-sha1" | "hmac-sha224" | "hmac-sha256" | "hmac-sha384" | "hmac-sha512";
        tsigSecret: string;
        zones: string[];
    } | {
        providerType: "technitium";
        apiUrl: string;
        apiToken: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "coredns";
        etcdEndpoints: string;
        username?: string | undefined;
        password?: string | undefined;
        zones: string[];
        tlsSkipVerify: boolean;
    } | {
        providerType: "unbound";
        serverId: string;
        configPath: string;
        zones: string[];
    } | {
        providerType: "custom";
        baseUrl: string;
        apiToken: string;
        zones: string[];
        allowInsecureTls: boolean;
    } | {
        providerType: "aether-mailer-internal";
        defaultTtl: number;
    };
    organizationId: string;
    createdAt: string;
}>;
export declare const removeDnsProvider: (dnsProviderId: string) => Promise<{
    config: {
        providerType: "cloudflare";
        apiToken: string;
    } | {
        providerType: "route53";
        accessKeyId: string;
        secretAccessKey: string;
    } | {
        providerType: "porkbun";
        apiKey: string;
        secretApiKey: string;
    } | {
        providerType: "infomaniak";
        apiToken: string;
    } | {
        providerType: "ovh";
        endpoint: "kimsufi-ca" | "kimsufi-eu" | "ovh-ca" | "ovh-eu" | "ovh-us" | "soyoustart-ca" | "soyoustart-eu";
        applicationKey: string;
        applicationSecret: string;
        consumerKey: string;
    } | {
        providerType: "hetzner";
        apiToken: string;
    } | {
        providerType: "digitalocean";
        apiToken: string;
    } | {
        providerType: "gandi";
        apiKey: string;
        sharingId?: string | undefined;
    } | {
        providerType: "vultr";
        apiKey: string;
    } | {
        providerType: "linode";
        apiToken: string;
    } | {
        providerType: "desec";
        apiToken: string;
    } | {
        providerType: "bunny";
        apiKey: string;
    } | {
        providerType: "ns1";
        apiKey: string;
    } | {
        providerType: "godaddy";
        apiKey: string;
        apiSecret: string;
        shopperId?: string | undefined;
    } | {
        providerType: "namecheap";
        apiUser: string;
        apiKey: string;
        userName: string;
        clientIp: string;
    } | {
        providerType: "cloudns";
        authId: string;
        authPassword: string;
        subAuthId?: string | undefined;
    } | {
        providerType: "powerdns";
        apiUrl: string;
        apiKey: string;
        serverId: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "bind";
        serverId: string;
        serverAddress: string;
        port: number;
        tsigKeyName: string;
        tsigAlgorithm: "hmac-md5" | "hmac-sha1" | "hmac-sha224" | "hmac-sha256" | "hmac-sha384" | "hmac-sha512";
        tsigSecret: string;
        zones: string[];
    } | {
        providerType: "technitium";
        apiUrl: string;
        apiToken: string;
        allowInsecureTls: boolean;
    } | {
        providerType: "coredns";
        etcdEndpoints: string;
        username?: string | undefined;
        password?: string | undefined;
        zones: string[];
        tlsSkipVerify: boolean;
    } | {
        providerType: "unbound";
        serverId: string;
        configPath: string;
        zones: string[];
    } | {
        providerType: "custom";
        baseUrl: string;
        apiToken: string;
        zones: string[];
        allowInsecureTls: boolean;
    } | {
        providerType: "aether-mailer-internal";
        defaultTtl: number;
    };
    createdAt: string;
    dnsProviderId: string;
    name: string;
    organizationId: string;
    providerType: "bind" | "bunny" | "cloudflare" | "cloudns" | "coredns" | "custom" | "desec" | "digitalocean" | "gandi" | "godaddy" | "hetzner" | "infomaniak" | "linode" | "namecheap" | "aether-mailer-internal" | "ns1" | "ovh" | "porkbun" | "powerdns" | "route53" | "technitium" | "unbound" | "vultr";
}>;
export declare const testDnsProviderConnection: (config: DnsProviderConfig, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<void>;
export declare const listDnsProviderZones: (config: DnsProviderConfig, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<import("../utils/dns/index.js").DnsZone[]>;
export declare const listDnsProviderRecords: (config: DnsProviderConfig, zoneId: string, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<import("../utils/dns/index.js").DnsRecord[]>;
export declare const createDnsProviderRecord: (config: DnsProviderConfig, record: DnsRecordInput, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<{
    id: string;
}>;
export declare const updateDnsProviderRecord: (config: DnsProviderConfig, zoneId: string, recordId: string, record: Omit<DnsRecordInput, "zoneId">, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<{
    id: string;
}>;
export declare const deleteDnsProviderRecord: (config: DnsProviderConfig, zoneId: string, recordId: string, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<void>;
export declare const exportDnsProviderZone: (config: DnsProviderConfig, zoneName: string, zoneId: string, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<string>;
export interface DnsZoneImportResult {
    created: number;
    failed: number;
    errors: string[];
}
/**
 * Parses a BIND-style zone file and writes every supported record through the
 * provider adapter, so an import works the same for managed, self-hosted and
 * internal providers.
 */
export declare const importDnsProviderZone: (config: DnsProviderConfig, zoneId: string, zoneName: string, content: string, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<DnsZoneImportResult>;
export interface DnsProviderDescriptor {
    providerType: DnsProviderConfig["providerType"];
    category: ReturnType<typeof getDnsProviderCategory>;
    capabilities: ReturnType<typeof getDnsCapabilities>;
}
/**
 * Capability matrix for every provider type, so the UI can show what a provider
 * supports even before one is connected.
 */
export declare const listDnsProviderDescriptors: () => DnsProviderDescriptor[];
/**
 * Probes a provider and reports its health. The probe reuses the adapter's
 * `testConnection`, so a provider that reports `connected` is also reachable
 * for the routine zone/record operations.
 */
export declare const getDnsProviderHealth: (config: DnsProviderConfig, provider?: Pick<DnsProvider, "dnsProviderId" | "organizationId">) => Promise<{
    status: "connected" | "degraded" | "unreachable" | "misconfigured";
    checkedAt: string;
    latencyMs: number | null;
    message?: string;
    zoneCount?: number;
}>;
