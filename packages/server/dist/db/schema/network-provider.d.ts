import { z } from "zod";
/**
 * A network provider is the connectivity layer behind one or more networks.
 * Docker's own networking is a provider, WireGuard/Tailscale/OpenVPN are
 * providers, and organizations with their own connectivity platform can plug
 * in through the `custom` adapter. The rest of Aether Mailer only needs a provider
 * id and a network id, never the vendor specifics.
 *
 * Secrets are never stored inline: configs carry *references* to entries in the
 * existing secret store, keeping keys out of the database and the API.
 */
export declare const networkProviderTypes: readonly ["docker", "wireguard", "tailscale", "openvpn", "custom"];
export type NetworkProviderType = (typeof networkProviderTypes)[number];
export declare const networkProviderType: import("drizzle-orm/pg-core").PgEnum<["docker", "wireguard", "tailscale", "openvpn", "custom"]>;
export declare const dockerNetworkConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"docker">;
    defaultDriver: z.ZodDefault<z.ZodEnum<{
        bridge: "bridge";
        overlay: "overlay";
    }>>;
    serverId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const wireguardNetworkConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"wireguard">;
    interfaceName: z.ZodDefault<z.ZodString>;
    cidr: z.ZodString;
    listenPort: z.ZodDefault<z.ZodNumber>;
    endpoint: z.ZodOptional<z.ZodString>;
    publicKey: z.ZodOptional<z.ZodString>;
    privateKeySecretRef: z.ZodOptional<z.ZodString>;
    dns: z.ZodOptional<z.ZodString>;
    mtu: z.ZodOptional<z.ZodNumber>;
    persistentKeepalive: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>;
export declare const tailscaleNetworkConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"tailscale">;
    tailnet: z.ZodOptional<z.ZodString>;
    authKeySecretRef: z.ZodOptional<z.ZodString>;
    acceptRoutes: z.ZodDefault<z.ZodBoolean>;
    advertiseExitNode: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const openvpnProtocols: readonly ["udp", "tcp"];
export declare const openvpnNetworkConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"openvpn">;
    remote: z.ZodString;
    port: z.ZodDefault<z.ZodNumber>;
    protocol: z.ZodDefault<z.ZodEnum<{
        tcp: "tcp";
        udp: "udp";
    }>>;
    caSecretRef: z.ZodOptional<z.ZodString>;
    certSecretRef: z.ZodOptional<z.ZodString>;
    keySecretRef: z.ZodOptional<z.ZodString>;
    cipher: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const customNetworkConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"custom">;
    baseUrl: z.ZodString;
    apiTokenSecretRef: z.ZodOptional<z.ZodString>;
    cidr: z.ZodOptional<z.ZodString>;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const networkProviderConfigSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    providerType: z.ZodLiteral<"docker">;
    defaultDriver: z.ZodDefault<z.ZodEnum<{
        bridge: "bridge";
        overlay: "overlay";
    }>>;
    serverId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"wireguard">;
    interfaceName: z.ZodDefault<z.ZodString>;
    cidr: z.ZodString;
    listenPort: z.ZodDefault<z.ZodNumber>;
    endpoint: z.ZodOptional<z.ZodString>;
    publicKey: z.ZodOptional<z.ZodString>;
    privateKeySecretRef: z.ZodOptional<z.ZodString>;
    dns: z.ZodOptional<z.ZodString>;
    mtu: z.ZodOptional<z.ZodNumber>;
    persistentKeepalive: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"tailscale">;
    tailnet: z.ZodOptional<z.ZodString>;
    authKeySecretRef: z.ZodOptional<z.ZodString>;
    acceptRoutes: z.ZodDefault<z.ZodBoolean>;
    advertiseExitNode: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"openvpn">;
    remote: z.ZodString;
    port: z.ZodDefault<z.ZodNumber>;
    protocol: z.ZodDefault<z.ZodEnum<{
        tcp: "tcp";
        udp: "udp";
    }>>;
    caSecretRef: z.ZodOptional<z.ZodString>;
    certSecretRef: z.ZodOptional<z.ZodString>;
    keySecretRef: z.ZodOptional<z.ZodString>;
    cipher: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"custom">;
    baseUrl: z.ZodString;
    apiTokenSecretRef: z.ZodOptional<z.ZodString>;
    cidr: z.ZodOptional<z.ZodString>;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>], "providerType">;
export type NetworkProviderConfig = z.infer<typeof networkProviderConfigSchema>;
export declare const networkProvider: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "network_provider";
    schema: undefined;
    columns: {
        networkProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "networkProviderId";
            tableName: "network_provider";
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
            tableName: "network_provider";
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
            tableName: "network_provider";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "custom" | "docker" | "openvpn" | "tailscale" | "wireguard";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["docker", "wireguard", "tailscale", "openvpn", "custom"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        config: import("drizzle-orm/pg-core").PgColumn<{
            name: "config";
            tableName: "network_provider";
            dataType: "json";
            columnType: "PgJsonb";
            data: {
                providerType: "docker";
                defaultDriver: "bridge" | "overlay";
                serverId?: string | undefined;
            } | {
                providerType: "wireguard";
                interfaceName: string;
                cidr: string;
                listenPort: number;
                endpoint?: string | undefined;
                publicKey?: string | undefined;
                privateKeySecretRef?: string | undefined;
                dns?: string | undefined;
                mtu?: number | undefined;
                persistentKeepalive: number;
            } | {
                providerType: "tailscale";
                tailnet?: string | undefined;
                authKeySecretRef?: string | undefined;
                acceptRoutes: boolean;
                advertiseExitNode: boolean;
            } | {
                providerType: "openvpn";
                remote: string;
                port: number;
                protocol: "tcp" | "udp";
                caSecretRef?: string | undefined;
                certSecretRef?: string | undefined;
                keySecretRef?: string | undefined;
                cipher?: string | undefined;
            } | {
                providerType: "custom";
                baseUrl: string;
                apiTokenSecretRef?: string | undefined;
                cidr?: string | undefined;
                allowInsecureTls: boolean;
            };
            driverParam: unknown;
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
            $type: {
                providerType: "docker";
                defaultDriver: "bridge" | "overlay";
                serverId?: string | undefined;
            } | {
                providerType: "wireguard";
                interfaceName: string;
                cidr: string;
                listenPort: number;
                endpoint?: string | undefined;
                publicKey?: string | undefined;
                privateKeySecretRef?: string | undefined;
                dns?: string | undefined;
                mtu?: number | undefined;
                persistentKeepalive: number;
            } | {
                providerType: "tailscale";
                tailnet?: string | undefined;
                authKeySecretRef?: string | undefined;
                acceptRoutes: boolean;
                advertiseExitNode: boolean;
            } | {
                providerType: "openvpn";
                remote: string;
                port: number;
                protocol: "tcp" | "udp";
                caSecretRef?: string | undefined;
                certSecretRef?: string | undefined;
                keySecretRef?: string | undefined;
                cipher?: string | undefined;
            } | {
                providerType: "custom";
                baseUrl: string;
                apiTokenSecretRef?: string | undefined;
                cidr?: string | undefined;
                allowInsecureTls: boolean;
            };
        }>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "network_provider";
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
            tableName: "network_provider";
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
/**
 * A peer is one endpoint inside a VPN network — typically a registered Aether Mailer
 * server. Docker networks have no peers, so the table stays empty for them.
 */
export declare const networkPeer: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "network_peer";
    schema: undefined;
    columns: {
        networkPeerId: import("drizzle-orm/pg-core").PgColumn<{
            name: "networkPeerId";
            tableName: "network_peer";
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
        networkProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "networkProviderId";
            tableName: "network_peer";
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
            tableName: "network_peer";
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
        serverId: import("drizzle-orm/pg-core").PgColumn<{
            name: "serverId";
            tableName: "network_peer";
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
        address: import("drizzle-orm/pg-core").PgColumn<{
            name: "address";
            tableName: "network_peer";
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
        publicKey: import("drizzle-orm/pg-core").PgColumn<{
            name: "publicKey";
            tableName: "network_peer";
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
        endpoint: import("drizzle-orm/pg-core").PgColumn<{
            name: "endpoint";
            tableName: "network_peer";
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
        allowedIps: import("drizzle-orm/pg-core").PgColumn<{
            name: "allowedIps";
            tableName: "network_peer";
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
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "network_peer";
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
            tableName: "network_peer";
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
export declare const networkProviderRelations: import("drizzle-orm").Relations<"network_provider", {
    peers: import("drizzle-orm").Many<"network_peer">;
}>;
export declare const networkPeerRelations: import("drizzle-orm").Relations<"network_peer", {
    provider: import("drizzle-orm").One<"network_provider", true>;
    server: import("drizzle-orm").One<"server", false>;
}>;
export declare const networkPeerInputSchema: z.ZodObject<{
    name: z.ZodString;
    serverId: z.ZodOptional<z.ZodString>;
    address: z.ZodString;
    publicKey: z.ZodOptional<z.ZodString>;
    endpoint: z.ZodOptional<z.ZodString>;
    allowedIps: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export type NetworkPeerInput = z.infer<typeof networkPeerInputSchema>;
export declare const apiCreateNetworkProvider: z.ZodObject<{
    name: z.ZodString;
    config: z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"docker">;
        defaultDriver: z.ZodDefault<z.ZodEnum<{
            bridge: "bridge";
            overlay: "overlay";
        }>>;
        serverId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"wireguard">;
        interfaceName: z.ZodDefault<z.ZodString>;
        cidr: z.ZodString;
        listenPort: z.ZodDefault<z.ZodNumber>;
        endpoint: z.ZodOptional<z.ZodString>;
        publicKey: z.ZodOptional<z.ZodString>;
        privateKeySecretRef: z.ZodOptional<z.ZodString>;
        dns: z.ZodOptional<z.ZodString>;
        mtu: z.ZodOptional<z.ZodNumber>;
        persistentKeepalive: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"tailscale">;
        tailnet: z.ZodOptional<z.ZodString>;
        authKeySecretRef: z.ZodOptional<z.ZodString>;
        acceptRoutes: z.ZodDefault<z.ZodBoolean>;
        advertiseExitNode: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"openvpn">;
        remote: z.ZodString;
        port: z.ZodDefault<z.ZodNumber>;
        protocol: z.ZodDefault<z.ZodEnum<{
            tcp: "tcp";
            udp: "udp";
        }>>;
        caSecretRef: z.ZodOptional<z.ZodString>;
        certSecretRef: z.ZodOptional<z.ZodString>;
        keySecretRef: z.ZodOptional<z.ZodString>;
        cipher: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"custom">;
        baseUrl: z.ZodString;
        apiTokenSecretRef: z.ZodOptional<z.ZodString>;
        cidr: z.ZodOptional<z.ZodString>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>], "providerType">;
    peers: z.ZodDefault<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        serverId: z.ZodOptional<z.ZodString>;
        address: z.ZodString;
        publicKey: z.ZodOptional<z.ZodString>;
        endpoint: z.ZodOptional<z.ZodString>;
        allowedIps: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const apiUpdateNetworkProvider: z.ZodObject<{
    networkProviderId: z.ZodString;
    name: z.ZodString;
    config: z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"docker">;
        defaultDriver: z.ZodDefault<z.ZodEnum<{
            bridge: "bridge";
            overlay: "overlay";
        }>>;
        serverId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"wireguard">;
        interfaceName: z.ZodDefault<z.ZodString>;
        cidr: z.ZodString;
        listenPort: z.ZodDefault<z.ZodNumber>;
        endpoint: z.ZodOptional<z.ZodString>;
        publicKey: z.ZodOptional<z.ZodString>;
        privateKeySecretRef: z.ZodOptional<z.ZodString>;
        dns: z.ZodOptional<z.ZodString>;
        mtu: z.ZodOptional<z.ZodNumber>;
        persistentKeepalive: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"tailscale">;
        tailnet: z.ZodOptional<z.ZodString>;
        authKeySecretRef: z.ZodOptional<z.ZodString>;
        acceptRoutes: z.ZodDefault<z.ZodBoolean>;
        advertiseExitNode: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"openvpn">;
        remote: z.ZodString;
        port: z.ZodDefault<z.ZodNumber>;
        protocol: z.ZodDefault<z.ZodEnum<{
            tcp: "tcp";
            udp: "udp";
        }>>;
        caSecretRef: z.ZodOptional<z.ZodString>;
        certSecretRef: z.ZodOptional<z.ZodString>;
        keySecretRef: z.ZodOptional<z.ZodString>;
        cipher: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"custom">;
        baseUrl: z.ZodString;
        apiTokenSecretRef: z.ZodOptional<z.ZodString>;
        cidr: z.ZodOptional<z.ZodString>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>], "providerType">;
    peers: z.ZodDefault<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        serverId: z.ZodOptional<z.ZodString>;
        address: z.ZodString;
        publicKey: z.ZodOptional<z.ZodString>;
        endpoint: z.ZodOptional<z.ZodString>;
        allowedIps: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const apiFindOneNetworkProvider: z.ZodObject<{
    networkProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiRemoveNetworkProvider: z.ZodObject<{
    networkProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiTestNetworkProvider: z.ZodObject<{
    networkProviderId: z.ZodOptional<z.ZodString>;
    config: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"docker">;
        defaultDriver: z.ZodDefault<z.ZodEnum<{
            bridge: "bridge";
            overlay: "overlay";
        }>>;
        serverId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"wireguard">;
        interfaceName: z.ZodDefault<z.ZodString>;
        cidr: z.ZodString;
        listenPort: z.ZodDefault<z.ZodNumber>;
        endpoint: z.ZodOptional<z.ZodString>;
        publicKey: z.ZodOptional<z.ZodString>;
        privateKeySecretRef: z.ZodOptional<z.ZodString>;
        dns: z.ZodOptional<z.ZodString>;
        mtu: z.ZodOptional<z.ZodNumber>;
        persistentKeepalive: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"tailscale">;
        tailnet: z.ZodOptional<z.ZodString>;
        authKeySecretRef: z.ZodOptional<z.ZodString>;
        acceptRoutes: z.ZodDefault<z.ZodBoolean>;
        advertiseExitNode: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"openvpn">;
        remote: z.ZodString;
        port: z.ZodDefault<z.ZodNumber>;
        protocol: z.ZodDefault<z.ZodEnum<{
            tcp: "tcp";
            udp: "udp";
        }>>;
        caSecretRef: z.ZodOptional<z.ZodString>;
        certSecretRef: z.ZodOptional<z.ZodString>;
        keySecretRef: z.ZodOptional<z.ZodString>;
        cipher: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"custom">;
        baseUrl: z.ZodString;
        apiTokenSecretRef: z.ZodOptional<z.ZodString>;
        cidr: z.ZodOptional<z.ZodString>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>], "providerType">>;
    peers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        serverId: z.ZodOptional<z.ZodString>;
        address: z.ZodString;
        publicKey: z.ZodOptional<z.ZodString>;
        endpoint: z.ZodOptional<z.ZodString>;
        allowedIps: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
