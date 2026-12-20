import type { DnsProviderConfig } from "../../db/schema/index.js";
import { type InternalConfigWithProvider } from "./internal.js";
import type { DnsCapabilityMatrix, DnsClient } from "./types.js";
export declare const getDnsClient: (providerType: DnsProviderConfig["providerType"]) => DnsClient<{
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
}>;
export declare const getDnsCapabilities: (providerType: DnsProviderConfig["providerType"]) => DnsCapabilityMatrix;
export declare const getDnsProviderCategory: (providerType: DnsProviderConfig["providerType"]) => import("./types.js").DnsProviderCategory;
export type { InternalConfigWithProvider };
export * from "./types.js";
export * from "./http.js";
export * from "./zone-file.js";
