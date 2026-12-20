import { type apiCreateNetwork } from "../db/schema/index.js";
import type { z } from "zod";
import type { ApplicationNested } from "../utils/builders/index.js";
/**
 * Dedicated per-service network used when `isolatedNetwork` is on. The prefix
 * keeps it out of the way of user networks and the reserved ones.
 */
export declare const ISOLATED_NETWORK_PREFIX = "aether-mailer-iso";
export declare const isolatedNetworkName: (appName: string) => string;
/**
 * Makes sure a service's dedicated overlay network exists, creating it if
 * needed. Idempotent, so it is safe to call on every deploy. The service stays
 * attached to aether-mailer-network as well, which is how Traefik keeps serving its
 * domains while it is otherwise isolated.
 */
export declare const ensureIsolatedNetwork: (appName: string, serverId?: string | null) => Promise<string>;
export declare const findNetworksToSync: (organizationId: string, serverId: string | null) => Promise<{
    importable: {
        name: string;
        driver: string;
        internal: boolean;
        attachable: boolean;
        subnets: string[];
    }[];
    missing: {
        networkId: string;
        name: string;
    }[];
    changed: {
        networkId: string;
        name: string;
        driver: string | undefined;
        internal: boolean;
        attachable: boolean;
    }[];
}>;
export declare const importDockerNetworks: (organizationId: string, serverId: string | null, names: string[]) => Promise<{
    imported: string[];
    errors: {
        name: string;
        error: string;
    }[];
}>;
export declare const resyncNetwork: (networkId: string, organizationId: string) => Promise<{
    networkId: string;
    name: string;
    dockerId: string | null;
    driver: "bridge" | "overlay";
    internal: boolean;
    attachable: boolean;
    enableIPv4: boolean;
    enableIPv6: boolean;
    mtu: number | null;
    ipam: {
        driver?: string;
        config?: Array<{
            subnet?: string;
            gateway?: string;
            ipRange?: string;
        }>;
    } | null;
    createdAt: string;
    organizationId: string;
    serverId: string | null;
    networkProviderId: string | null;
}>;
export declare const findNetworkById: (networkId: string) => Promise<{
    networkId: string;
    name: string;
    dockerId: string | null;
    driver: "bridge" | "overlay";
    internal: boolean;
    attachable: boolean;
    enableIPv4: boolean;
    enableIPv6: boolean;
    mtu: number | null;
    ipam: {
        driver?: string;
        config?: Array<{
            subnet?: string;
            gateway?: string;
            ipRange?: string;
        }>;
    } | null;
    createdAt: string;
    organizationId: string;
    serverId: string | null;
    networkProviderId: string | null;
}>;
export declare const createNetwork: (input: z.infer<typeof apiCreateNetwork>, organizationId: string) => Promise<{
    attachable: boolean;
    createdAt: string;
    dockerId: string | null;
    driver: "bridge" | "overlay";
    enableIPv4: boolean;
    enableIPv6: boolean;
    internal: boolean;
    ipam: {
        driver?: string;
        config?: Array<{
            subnet?: string;
            gateway?: string;
            ipRange?: string;
        }>;
    } | null;
    mtu: number | null;
    name: string;
    networkId: string;
    networkProviderId: string | null;
    organizationId: string;
    serverId: string | null;
}>;
export declare const recreateNetwork: (networkId: string) => Promise<{
    networkId: string;
    name: string;
    dockerId: string | null;
    driver: "bridge" | "overlay";
    internal: boolean;
    attachable: boolean;
    enableIPv4: boolean;
    enableIPv6: boolean;
    mtu: number | null;
    ipam: {
        driver?: string;
        config?: Array<{
            subnet?: string;
            gateway?: string;
            ipRange?: string;
        }>;
    } | null;
    createdAt: string;
    organizationId: string;
    serverId: string | null;
    networkProviderId: string | null;
}>;
export declare const resolveServiceNetworks: (application: Partial<ApplicationNested>) => Promise<import("../db/index.js").NetworkSwarm[] | {
    Target: string;
}[]>;
export declare const inspectNetwork: (networkId: string) => Promise<any>;
export declare const removeNetwork: (networkId: string) => Promise<{
    attachable: boolean;
    createdAt: string;
    dockerId: string | null;
    driver: "bridge" | "overlay";
    enableIPv4: boolean;
    enableIPv6: boolean;
    internal: boolean;
    ipam: {
        driver?: string;
        config?: Array<{
            subnet?: string;
            gateway?: string;
            ipRange?: string;
        }>;
    } | null;
    mtu: number | null;
    name: string;
    networkId: string;
    networkProviderId: string | null;
    organizationId: string;
    serverId: string | null;
}>;
