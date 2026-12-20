import { type apiCreateNetworkProvider, type NetworkPeerInput, type NetworkProviderConfig, networkPeer, networkProvider } from "../db/schema/index.js";
import { getNetworkCapabilities, getNetworkProviderCategory } from "../utils/network/index.js";
import type { z } from "zod";
export type NetworkProvider = typeof networkProvider.$inferSelect;
export type NetworkPeer = typeof networkPeer.$inferSelect;
export declare const NETWORK_PROVIDER_SECRET_MASK = "********";
export declare const maskNetworkProviderConfig: (config: NetworkProviderConfig) => NetworkProviderConfig;
export declare const mergeNetworkProviderConfig: (incoming: NetworkProviderConfig, existing: NetworkProviderConfig) => NetworkProviderConfig;
export declare const createNetworkProvider: (input: z.infer<typeof apiCreateNetworkProvider>, organizationId: string) => Promise<{
    config: {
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
    createdAt: string;
    name: string;
    networkProviderId: string;
    organizationId: string;
    providerType: "custom" | "docker" | "openvpn" | "tailscale" | "wireguard";
}>;
export declare const findNetworkProviderById: (networkProviderId: string) => Promise<{
    config: {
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
    createdAt: string;
    name: string;
    networkProviderId: string;
    organizationId: string;
    providerType: "custom" | "docker" | "openvpn" | "tailscale" | "wireguard";
}>;
export declare const findNetworkProviderInOrganization: (networkProviderId: string, organizationId: string) => Promise<{
    config: {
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
    createdAt: string;
    name: string;
    networkProviderId: string;
    organizationId: string;
    providerType: "custom" | "docker" | "openvpn" | "tailscale" | "wireguard";
}>;
export declare const findNetworkProvidersByOrganizationId: (organizationId: string) => Promise<{
    config: {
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
    createdAt: string;
    name: string;
    networkProviderId: string;
    organizationId: string;
    providerType: "custom" | "docker" | "openvpn" | "tailscale" | "wireguard";
}[]>;
export declare const listNetworkProviderPeers: (networkProviderId: string) => Promise<{
    address: string;
    allowedIps: string[];
    createdAt: string;
    endpoint: string | null;
    name: string;
    networkPeerId: string;
    networkProviderId: string;
    organizationId: string;
    publicKey: string | null;
    serverId: string | null;
}[]>;
export declare const updateNetworkProvider: (networkProviderId: string, name: string, config: NetworkProviderConfig, peers: NetworkPeerInput[], organizationId: string) => Promise<{
    networkProviderId: string;
    name: string;
    providerType: "custom" | "docker" | "openvpn" | "tailscale" | "wireguard";
    config: {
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
    organizationId: string;
    createdAt: string;
}>;
export declare const removeNetworkProvider: (networkProviderId: string) => Promise<{
    config: {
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
    createdAt: string;
    name: string;
    networkProviderId: string;
    organizationId: string;
    providerType: "custom" | "docker" | "openvpn" | "tailscale" | "wireguard";
}>;
/**
 * Probes a provider. Docker providers are checked against the live daemon;
 * VPN providers validate their declarative config until the agent-side
 * handshake checks land. A provider that reports `connected` is safe to use
 * for routine operations.
 */
export declare const testNetworkProviderConnection: (config: NetworkProviderConfig) => Promise<void>;
export declare const getNetworkProviderHealth: (config: NetworkProviderConfig, peerCount?: number) => Promise<{
    status: "connected" | "degraded" | "unreachable" | "misconfigured";
    checkedAt: string;
    latencyMs: number | null;
    message?: string;
    peerCount?: number;
}>;
export interface NetworkProviderDescriptor {
    providerType: NetworkProviderConfig["providerType"];
    category: ReturnType<typeof getNetworkProviderCategory>;
    capabilities: ReturnType<typeof getNetworkCapabilities>;
}
/**
 * Capability matrix for every provider type, so the Console can show what a
 * provider supports before one is connected.
 */
export declare const listNetworkProviderDescriptors: () => NetworkProviderDescriptor[];
