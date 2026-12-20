import type { NetworkProviderConfig } from "../../db/schema/index.js";
/**
 * A network provider is the connectivity layer behind one or more networks.
 * Docker's native networking is just one provider: the abstraction keeps VPN
 * providers (WireGuard, Tailscale, OpenVPN) first-class instead of bolting them
 * on as a secondary toggle.
 */
export type NetworkProviderCategory = "native" | "vpn" | "byo";
export declare const networkCapabilities: readonly ["networks", "bridge", "overlay", "ipam", "internal", "attachable", "peers", "subnets", "mesh", "multiServer", "encrypted", "remoteAccess", "natTraversal", "healthChecks", "automaticSync", "connectivityTest"];
export type NetworkCapability = (typeof networkCapabilities)[number];
export type NetworkCapabilityMatrix = Record<NetworkCapability, boolean>;
export declare const networkCapabilityLabels: Record<NetworkCapability, string>;
/** Every capability disabled — the safe default for unknown adapters. */
export declare const noNetworkCapabilities: NetworkCapabilityMatrix;
/** Every capability enabled — used by adapters that support the full model. */
export declare const fullNetworkCapabilities: NetworkCapabilityMatrix;
export type NetworkProviderHealthStatus = "connected" | "degraded" | "unreachable" | "misconfigured";
export interface NetworkProviderHealth {
    status: NetworkProviderHealthStatus;
    checkedAt: string;
    /** Round-trip time of the health probe, when one could be measured. */
    latencyMs: number | null;
    message?: string;
    /** Number of peers reachable at the last check, when known. */
    peerCount?: number;
}
export declare const networkProviderCategory: Record<NetworkProviderConfig["providerType"], NetworkProviderCategory>;
