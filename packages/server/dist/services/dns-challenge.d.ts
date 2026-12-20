import { type DnsChallengeAdapter } from "../utils/tls/order.js";
export declare const challengeReceiptId: (params: {
    organizationId: string;
    name: string;
    value: string;
}) => string;
export declare function challengeTarget(organizationId: string, hostname: string): Promise<{
    provider: {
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
    };
    client: import("../utils/dns/index.js").DnsClient<{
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
    zoneId: string;
    name: string;
    ns: string[];
}>;
export declare function cleanupReceiptById(receiptId: string, options?: {
    force?: boolean;
}): Promise<boolean>;
/**
 * Cleanup every durable receipt independently. A failing provider for one
 * organization keeps its own receipt for retry and never blocks others.
 */
export declare function cleanupReceipts(): Promise<{
    cleaned: number;
    failed: number;
}>;
/** Backward-compatible single-receipt cleanup entry point. */
export declare function cleanupReceipt(): Promise<void>;
export declare function challengeAdapter(organizationId: string): DnsChallengeAdapter;
