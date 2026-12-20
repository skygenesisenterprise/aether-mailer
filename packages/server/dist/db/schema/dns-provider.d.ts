import { z } from "zod";
/**
 * Every provider Aether Mailer can talk to. Aether Mailer never assumes DNS means one SaaS
 * vendor: managed providers, infrastructure the user operates themselves, and
 * Aether Mailer's own internal DNS all sit behind the same adapter contract.
 */
export declare const dnsProviderTypes: readonly ["cloudflare", "route53", "porkbun", "infomaniak", "ovh", "hetzner", "digitalocean", "gandi", "vultr", "linode", "desec", "bunny", "ns1", "godaddy", "namecheap", "cloudns", "powerdns", "bind", "technitium", "coredns", "unbound", "custom", "aether-mailer-internal"];
export type DnsProviderType = (typeof dnsProviderTypes)[number];
export declare const dnsProviderType: import("drizzle-orm/pg-core").PgEnum<["cloudflare", "route53", "porkbun", "infomaniak", "ovh", "hetzner", "digitalocean", "gandi", "vultr", "linode", "desec", "bunny", "ns1", "godaddy", "namecheap", "cloudns", "powerdns", "bind", "technitium", "coredns", "unbound", "custom", "aether-mailer-internal"]>;
export declare const cloudflareDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"cloudflare">;
    apiToken: z.ZodString;
}, z.core.$strip>;
export declare const route53DnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"route53">;
    accessKeyId: z.ZodString;
    secretAccessKey: z.ZodString;
}, z.core.$strip>;
export declare const porkbunDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"porkbun">;
    apiKey: z.ZodString;
    secretApiKey: z.ZodString;
}, z.core.$strip>;
export declare const infomaniakDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"infomaniak">;
    apiToken: z.ZodString;
}, z.core.$strip>;
export declare const ovhApiEndpoints: readonly ["ovh-eu", "ovh-ca", "ovh-us", "kimsufi-eu", "kimsufi-ca", "soyoustart-eu", "soyoustart-ca"];
export declare const ovhDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"ovh">;
    endpoint: z.ZodDefault<z.ZodEnum<{
        "kimsufi-ca": "kimsufi-ca";
        "kimsufi-eu": "kimsufi-eu";
        "ovh-ca": "ovh-ca";
        "ovh-eu": "ovh-eu";
        "ovh-us": "ovh-us";
        "soyoustart-ca": "soyoustart-ca";
        "soyoustart-eu": "soyoustart-eu";
    }>>;
    applicationKey: z.ZodString;
    applicationSecret: z.ZodString;
    consumerKey: z.ZodString;
}, z.core.$strip>;
export declare const hetznerDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"hetzner">;
    apiToken: z.ZodString;
}, z.core.$strip>;
export declare const digitaloceanDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"digitalocean">;
    apiToken: z.ZodString;
}, z.core.$strip>;
export declare const gandiDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"gandi">;
    apiKey: z.ZodString;
    sharingId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const vultrDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"vultr">;
    apiKey: z.ZodString;
}, z.core.$strip>;
export declare const linodeDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"linode">;
    apiToken: z.ZodString;
}, z.core.$strip>;
export declare const desecDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"desec">;
    apiToken: z.ZodString;
}, z.core.$strip>;
export declare const bunnyDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"bunny">;
    apiKey: z.ZodString;
}, z.core.$strip>;
export declare const ns1DnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"ns1">;
    apiKey: z.ZodString;
}, z.core.$strip>;
export declare const godaddyDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"godaddy">;
    apiKey: z.ZodString;
    apiSecret: z.ZodString;
    shopperId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const namecheapDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"namecheap">;
    apiUser: z.ZodString;
    apiKey: z.ZodString;
    userName: z.ZodString;
    clientIp: z.ZodString;
}, z.core.$strip>;
export declare const cloudnsDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"cloudns">;
    authId: z.ZodString;
    authPassword: z.ZodString;
    subAuthId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const powerdnsDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"powerdns">;
    apiUrl: z.ZodString;
    apiKey: z.ZodString;
    serverId: z.ZodDefault<z.ZodString>;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const bindTsigAlgorithms: readonly ["hmac-md5", "hmac-sha1", "hmac-sha224", "hmac-sha256", "hmac-sha384", "hmac-sha512"];
export declare const bindDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"bind">;
    serverId: z.ZodString;
    serverAddress: z.ZodString;
    port: z.ZodDefault<z.ZodNumber>;
    tsigKeyName: z.ZodString;
    tsigAlgorithm: z.ZodDefault<z.ZodEnum<{
        "hmac-md5": "hmac-md5";
        "hmac-sha1": "hmac-sha1";
        "hmac-sha224": "hmac-sha224";
        "hmac-sha256": "hmac-sha256";
        "hmac-sha384": "hmac-sha384";
        "hmac-sha512": "hmac-sha512";
    }>>;
    tsigSecret: z.ZodString;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export declare const technitiumDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"technitium">;
    apiUrl: z.ZodString;
    apiToken: z.ZodString;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
/**
 * CoreDNS has no management API of its own; the usual way to drive it is the
 * etcd plugin, so the adapter talks to the etcd v3 HTTP gateway.
 */
export declare const corednsDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"coredns">;
    etcdEndpoints: z.ZodString;
    username: z.ZodOptional<z.ZodString>;
    password: z.ZodOptional<z.ZodString>;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    tlsSkipVerify: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
/**
 * Unbound serves local zones rather than acting as an authoritative server, so
 * the adapter drives it through `unbound-control` on the registered server.
 */
export declare const unboundDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"unbound">;
    serverId: z.ZodString;
    configPath: z.ZodDefault<z.ZodString>;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
/**
 * Adapter for organizations with their own DNS platform. Aether Mailer speaks a small
 * documented HTTP contract instead of natively knowing the product.
 */
export declare const customDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"custom">;
    baseUrl: z.ZodString;
    apiToken: z.ZodString;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const aether-mailerInternalDnsConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"aether-mailer-internal">;
    defaultTtl: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>;
export declare const dnsProviderConfigSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    providerType: z.ZodLiteral<"cloudflare">;
    apiToken: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"route53">;
    accessKeyId: z.ZodString;
    secretAccessKey: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"porkbun">;
    apiKey: z.ZodString;
    secretApiKey: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"infomaniak">;
    apiToken: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"ovh">;
    endpoint: z.ZodDefault<z.ZodEnum<{
        "kimsufi-ca": "kimsufi-ca";
        "kimsufi-eu": "kimsufi-eu";
        "ovh-ca": "ovh-ca";
        "ovh-eu": "ovh-eu";
        "ovh-us": "ovh-us";
        "soyoustart-ca": "soyoustart-ca";
        "soyoustart-eu": "soyoustart-eu";
    }>>;
    applicationKey: z.ZodString;
    applicationSecret: z.ZodString;
    consumerKey: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"hetzner">;
    apiToken: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"digitalocean">;
    apiToken: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"gandi">;
    apiKey: z.ZodString;
    sharingId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"vultr">;
    apiKey: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"linode">;
    apiToken: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"desec">;
    apiToken: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"bunny">;
    apiKey: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"ns1">;
    apiKey: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"godaddy">;
    apiKey: z.ZodString;
    apiSecret: z.ZodString;
    shopperId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"namecheap">;
    apiUser: z.ZodString;
    apiKey: z.ZodString;
    userName: z.ZodString;
    clientIp: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"cloudns">;
    authId: z.ZodString;
    authPassword: z.ZodString;
    subAuthId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"powerdns">;
    apiUrl: z.ZodString;
    apiKey: z.ZodString;
    serverId: z.ZodDefault<z.ZodString>;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"bind">;
    serverId: z.ZodString;
    serverAddress: z.ZodString;
    port: z.ZodDefault<z.ZodNumber>;
    tsigKeyName: z.ZodString;
    tsigAlgorithm: z.ZodDefault<z.ZodEnum<{
        "hmac-md5": "hmac-md5";
        "hmac-sha1": "hmac-sha1";
        "hmac-sha224": "hmac-sha224";
        "hmac-sha256": "hmac-sha256";
        "hmac-sha384": "hmac-sha384";
        "hmac-sha512": "hmac-sha512";
    }>>;
    tsigSecret: z.ZodString;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"technitium">;
    apiUrl: z.ZodString;
    apiToken: z.ZodString;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"coredns">;
    etcdEndpoints: z.ZodString;
    username: z.ZodOptional<z.ZodString>;
    password: z.ZodOptional<z.ZodString>;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    tlsSkipVerify: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"unbound">;
    serverId: z.ZodString;
    configPath: z.ZodDefault<z.ZodString>;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"custom">;
    baseUrl: z.ZodString;
    apiToken: z.ZodString;
    zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"aether-mailer-internal">;
    defaultTtl: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>], "providerType">;
export type DnsProviderConfig = z.infer<typeof dnsProviderConfigSchema>;
export declare const dnsProvider: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "dns_provider";
    schema: undefined;
    columns: {
        dnsProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "dnsProviderId";
            tableName: "dns_provider";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        name: import("drizzle-orm/pg-core").PgColumn<{
            name: "name";
            tableName: "dns_provider";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        providerType: import("drizzle-orm/pg-core").PgColumn<{
            name: "providerType";
            tableName: "dns_provider";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "bind" | "bunny" | "cloudflare" | "cloudns" | "coredns" | "custom" | "desec" | "digitalocean" | "gandi" | "godaddy" | "hetzner" | "infomaniak" | "linode" | "namecheap" | "aether-mailer-internal" | "ns1" | "ovh" | "porkbun" | "powerdns" | "route53" | "technitium" | "unbound" | "vultr";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["cloudflare", "route53", "porkbun", "infomaniak", "ovh", "hetzner", "digitalocean", "gandi", "vultr", "linode", "desec", "bunny", "ns1", "godaddy", "namecheap", "cloudns", "powerdns", "bind", "technitium", "coredns", "unbound", "custom", "aether-mailer-internal"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        config: import("drizzle-orm/pg-core").PgColumn<{
            name: "config";
            tableName: "dns_provider";
            dataType: "custom";
            columnType: "PgCustomColumn";
            data: {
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
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            pgColumnBuilderBrand: 'PgCustomColumnBuilderBrand';
        }>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "dns_provider";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "dns_provider";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
export declare const dnsRecordTypeEnum: import("drizzle-orm/pg-core").PgEnum<["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SRV", "CAA", "PTR"]>;
/**
 * Zones and records owned by the first-party Aether Mailer Internal DNS provider.
 * They are the source of truth for the internal adapter, which is why they are
 * persisted instead of being resolved inside the web application.
 */
export declare const dnsZone: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "dns_zone";
    schema: undefined;
    columns: {
        dnsZoneId: import("drizzle-orm/pg-core").PgColumn<{
            name: "dnsZoneId";
            tableName: "dns_zone";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        dnsProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "dnsProviderId";
            tableName: "dns_zone";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "dns_zone";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        name: import("drizzle-orm/pg-core").PgColumn<{
            name: "name";
            tableName: "dns_zone";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        scope: import("drizzle-orm/pg-core").PgColumn<{
            name: "scope";
            tableName: "dns_zone";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "dns_zone";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
export declare const dnsRecord: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "dns_record";
    schema: undefined;
    columns: {
        dnsRecordId: import("drizzle-orm/pg-core").PgColumn<{
            name: "dnsRecordId";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        dnsZoneId: import("drizzle-orm/pg-core").PgColumn<{
            name: "dnsZoneId";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        type: import("drizzle-orm/pg-core").PgColumn<{
            name: "type";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "A" | "AAAA" | "CAA" | "CNAME" | "MX" | "NS" | "PTR" | "SRV" | "TXT";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SRV", "CAA", "PTR"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        name: import("drizzle-orm/pg-core").PgColumn<{
            name: "name";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        content: import("drizzle-orm/pg-core").PgColumn<{
            name: "content";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        ttl: import("drizzle-orm/pg-core").PgColumn<{
            name: "ttl";
            tableName: "dns_record";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        comment: import("drizzle-orm/pg-core").PgColumn<{
            name: "comment";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        tags: import("drizzle-orm/pg-core").PgColumn<{
            name: "tags";
            tableName: "dns_record";
            dataType: "json";
            columnType: "PgJsonb";
            data: string[];
            driverParam: unknown;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            $type: string[];
        }>;
        ownership: import("drizzle-orm/pg-core").PgColumn<{
            name: "ownership";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        updatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "updatedAt";
            tableName: "dns_record";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
export declare const dnsProviderRelations: import("drizzle-orm").Relations<"dns_provider", {
    zones: import("drizzle-orm").Many<"dns_zone">;
}>;
export declare const dnsZoneRelations: import("drizzle-orm").Relations<"dns_zone", {
    provider: import("drizzle-orm").One<"dns_provider", true>;
    records: import("drizzle-orm").Many<"dns_record">;
}>;
export declare const dnsRecordRelations: import("drizzle-orm").Relations<"dns_record", {
    zone: import("drizzle-orm").One<"dns_zone", true>;
}>;
export declare const apiCreateDnsProvider: z.ZodObject<{
    name: z.ZodString;
    config: z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"cloudflare">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"route53">;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"porkbun">;
        apiKey: z.ZodString;
        secretApiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"infomaniak">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"ovh">;
        endpoint: z.ZodDefault<z.ZodEnum<{
            "kimsufi-ca": "kimsufi-ca";
            "kimsufi-eu": "kimsufi-eu";
            "ovh-ca": "ovh-ca";
            "ovh-eu": "ovh-eu";
            "ovh-us": "ovh-us";
            "soyoustart-ca": "soyoustart-ca";
            "soyoustart-eu": "soyoustart-eu";
        }>>;
        applicationKey: z.ZodString;
        applicationSecret: z.ZodString;
        consumerKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"hetzner">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"digitalocean">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"gandi">;
        apiKey: z.ZodString;
        sharingId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"vultr">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"linode">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"desec">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"bunny">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"ns1">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"godaddy">;
        apiKey: z.ZodString;
        apiSecret: z.ZodString;
        shopperId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"namecheap">;
        apiUser: z.ZodString;
        apiKey: z.ZodString;
        userName: z.ZodString;
        clientIp: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"cloudns">;
        authId: z.ZodString;
        authPassword: z.ZodString;
        subAuthId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"powerdns">;
        apiUrl: z.ZodString;
        apiKey: z.ZodString;
        serverId: z.ZodDefault<z.ZodString>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"bind">;
        serverId: z.ZodString;
        serverAddress: z.ZodString;
        port: z.ZodDefault<z.ZodNumber>;
        tsigKeyName: z.ZodString;
        tsigAlgorithm: z.ZodDefault<z.ZodEnum<{
            "hmac-md5": "hmac-md5";
            "hmac-sha1": "hmac-sha1";
            "hmac-sha224": "hmac-sha224";
            "hmac-sha256": "hmac-sha256";
            "hmac-sha384": "hmac-sha384";
            "hmac-sha512": "hmac-sha512";
        }>>;
        tsigSecret: z.ZodString;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"technitium">;
        apiUrl: z.ZodString;
        apiToken: z.ZodString;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"coredns">;
        etcdEndpoints: z.ZodString;
        username: z.ZodOptional<z.ZodString>;
        password: z.ZodOptional<z.ZodString>;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
        tlsSkipVerify: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"unbound">;
        serverId: z.ZodString;
        configPath: z.ZodDefault<z.ZodString>;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"custom">;
        baseUrl: z.ZodString;
        apiToken: z.ZodString;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aether-mailer-internal">;
        defaultTtl: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>], "providerType">;
}, z.core.$strip>;
export declare const apiUpdateDnsProvider: z.ZodObject<{
    dnsProviderId: z.ZodString;
    name: z.ZodString;
    config: z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"cloudflare">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"route53">;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"porkbun">;
        apiKey: z.ZodString;
        secretApiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"infomaniak">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"ovh">;
        endpoint: z.ZodDefault<z.ZodEnum<{
            "kimsufi-ca": "kimsufi-ca";
            "kimsufi-eu": "kimsufi-eu";
            "ovh-ca": "ovh-ca";
            "ovh-eu": "ovh-eu";
            "ovh-us": "ovh-us";
            "soyoustart-ca": "soyoustart-ca";
            "soyoustart-eu": "soyoustart-eu";
        }>>;
        applicationKey: z.ZodString;
        applicationSecret: z.ZodString;
        consumerKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"hetzner">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"digitalocean">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"gandi">;
        apiKey: z.ZodString;
        sharingId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"vultr">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"linode">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"desec">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"bunny">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"ns1">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"godaddy">;
        apiKey: z.ZodString;
        apiSecret: z.ZodString;
        shopperId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"namecheap">;
        apiUser: z.ZodString;
        apiKey: z.ZodString;
        userName: z.ZodString;
        clientIp: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"cloudns">;
        authId: z.ZodString;
        authPassword: z.ZodString;
        subAuthId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"powerdns">;
        apiUrl: z.ZodString;
        apiKey: z.ZodString;
        serverId: z.ZodDefault<z.ZodString>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"bind">;
        serverId: z.ZodString;
        serverAddress: z.ZodString;
        port: z.ZodDefault<z.ZodNumber>;
        tsigKeyName: z.ZodString;
        tsigAlgorithm: z.ZodDefault<z.ZodEnum<{
            "hmac-md5": "hmac-md5";
            "hmac-sha1": "hmac-sha1";
            "hmac-sha224": "hmac-sha224";
            "hmac-sha256": "hmac-sha256";
            "hmac-sha384": "hmac-sha384";
            "hmac-sha512": "hmac-sha512";
        }>>;
        tsigSecret: z.ZodString;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"technitium">;
        apiUrl: z.ZodString;
        apiToken: z.ZodString;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"coredns">;
        etcdEndpoints: z.ZodString;
        username: z.ZodOptional<z.ZodString>;
        password: z.ZodOptional<z.ZodString>;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
        tlsSkipVerify: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"unbound">;
        serverId: z.ZodString;
        configPath: z.ZodDefault<z.ZodString>;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"custom">;
        baseUrl: z.ZodString;
        apiToken: z.ZodString;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aether-mailer-internal">;
        defaultTtl: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>], "providerType">;
}, z.core.$strip>;
export declare const apiFindOneDnsProvider: z.ZodObject<{
    dnsProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiRemoveDnsProvider: z.ZodObject<{
    dnsProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiTestDnsProvider: z.ZodObject<{
    dnsProviderId: z.ZodOptional<z.ZodString>;
    config: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"cloudflare">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"route53">;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"porkbun">;
        apiKey: z.ZodString;
        secretApiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"infomaniak">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"ovh">;
        endpoint: z.ZodDefault<z.ZodEnum<{
            "kimsufi-ca": "kimsufi-ca";
            "kimsufi-eu": "kimsufi-eu";
            "ovh-ca": "ovh-ca";
            "ovh-eu": "ovh-eu";
            "ovh-us": "ovh-us";
            "soyoustart-ca": "soyoustart-ca";
            "soyoustart-eu": "soyoustart-eu";
        }>>;
        applicationKey: z.ZodString;
        applicationSecret: z.ZodString;
        consumerKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"hetzner">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"digitalocean">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"gandi">;
        apiKey: z.ZodString;
        sharingId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"vultr">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"linode">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"desec">;
        apiToken: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"bunny">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"ns1">;
        apiKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"godaddy">;
        apiKey: z.ZodString;
        apiSecret: z.ZodString;
        shopperId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"namecheap">;
        apiUser: z.ZodString;
        apiKey: z.ZodString;
        userName: z.ZodString;
        clientIp: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"cloudns">;
        authId: z.ZodString;
        authPassword: z.ZodString;
        subAuthId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"powerdns">;
        apiUrl: z.ZodString;
        apiKey: z.ZodString;
        serverId: z.ZodDefault<z.ZodString>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"bind">;
        serverId: z.ZodString;
        serverAddress: z.ZodString;
        port: z.ZodDefault<z.ZodNumber>;
        tsigKeyName: z.ZodString;
        tsigAlgorithm: z.ZodDefault<z.ZodEnum<{
            "hmac-md5": "hmac-md5";
            "hmac-sha1": "hmac-sha1";
            "hmac-sha224": "hmac-sha224";
            "hmac-sha256": "hmac-sha256";
            "hmac-sha384": "hmac-sha384";
            "hmac-sha512": "hmac-sha512";
        }>>;
        tsigSecret: z.ZodString;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"technitium">;
        apiUrl: z.ZodString;
        apiToken: z.ZodString;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"coredns">;
        etcdEndpoints: z.ZodString;
        username: z.ZodOptional<z.ZodString>;
        password: z.ZodOptional<z.ZodString>;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
        tlsSkipVerify: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"unbound">;
        serverId: z.ZodString;
        configPath: z.ZodDefault<z.ZodString>;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"custom">;
        baseUrl: z.ZodString;
        apiToken: z.ZodString;
        zones: z.ZodDefault<z.ZodArray<z.ZodString>>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aether-mailer-internal">;
        defaultTtl: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>], "providerType">>;
}, z.core.$strip>;
export declare const apiListDnsZones: z.ZodObject<{
    dnsProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiListDnsRecords: z.ZodObject<{
    dnsProviderId: z.ZodString;
    zoneId: z.ZodString;
}, z.core.$strip>;
export declare const dnsRecordTypes: readonly ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SRV", "CAA", "PTR"];
export type DnsRecordType = (typeof dnsRecordTypes)[number];
export declare const proxiableDnsRecordTypes: readonly ["A", "AAAA", "CNAME"];
export declare const apiCreateDnsRecord: z.ZodObject<{
    type: z.ZodEnum<{
        A: "A";
        AAAA: "AAAA";
        CAA: "CAA";
        CNAME: "CNAME";
        MX: "MX";
        NS: "NS";
        PTR: "PTR";
        SRV: "SRV";
        TXT: "TXT";
    }>;
    name: z.ZodString;
    content: z.ZodString;
    ttl: z.ZodOptional<z.ZodNumber>;
    proxied: z.ZodOptional<z.ZodBoolean>;
    comment: z.ZodOptional<z.ZodString>;
    tags: z.ZodOptional<z.ZodArray<z.ZodString>>;
    dnsProviderId: z.ZodString;
    zoneId: z.ZodString;
}, z.core.$strip>;
export declare const apiUpdateDnsRecord: z.ZodObject<{
    type: z.ZodEnum<{
        A: "A";
        AAAA: "AAAA";
        CAA: "CAA";
        CNAME: "CNAME";
        MX: "MX";
        NS: "NS";
        PTR: "PTR";
        SRV: "SRV";
        TXT: "TXT";
    }>;
    name: z.ZodString;
    content: z.ZodString;
    ttl: z.ZodOptional<z.ZodNumber>;
    proxied: z.ZodOptional<z.ZodBoolean>;
    comment: z.ZodOptional<z.ZodString>;
    tags: z.ZodOptional<z.ZodArray<z.ZodString>>;
    dnsProviderId: z.ZodString;
    zoneId: z.ZodString;
    recordId: z.ZodString;
}, z.core.$strip>;
export declare const apiDeleteDnsRecord: z.ZodObject<{
    dnsProviderId: z.ZodString;
    zoneId: z.ZodString;
    recordId: z.ZodString;
}, z.core.$strip>;
export declare const apiExportDnsZone: z.ZodObject<{
    dnsProviderId: z.ZodString;
    zoneId: z.ZodString;
}, z.core.$strip>;
export declare const apiImportDnsZone: z.ZodObject<{
    dnsProviderId: z.ZodString;
    zoneId: z.ZodString;
    content: z.ZodString;
}, z.core.$strip>;
