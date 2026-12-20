export type InternalDnsSyncStatus = "created" | "no-provider" | "no-ip" | "skipped";
export interface InternalDnsSyncResult {
    status: InternalDnsSyncStatus;
    providerId?: string;
    zone?: string;
    recordName?: string;
    message?: string;
}
export declare const findInternalDnsProvider: (organizationId: string) => Promise<{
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
} | undefined>;
export declare const ensureInternalDnsZone: (provider: {
    dnsProviderId: string;
    organizationId: string;
}, name: string) => Promise<string>;
/**
 * Registers a LAN/internal domain in the organization's Aether Mailer Internal DNS
 * provider so `gitlab.aether-mailer.lan` or `gitlab.aether-mailer.local` resolves without
 * any external DNS. Public and localhost domains are ignored. The provider is
 * never created implicitly: when none exists the caller receives `no-provider`
 * and can point the user at the DNS settings page.
 */
export declare const syncDomainToInternalDns: ({ host, serverId, organizationId, }: {
    host: string;
    serverId?: string | null;
    organizationId: string;
}) => Promise<InternalDnsSyncResult>;
