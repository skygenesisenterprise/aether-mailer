export interface NetworkIpUsage {
    name: string;
    driver: string;
    subnet: string | null;
    containersInUse: number;
    capacity: number | null;
    percentUsed: number | null;
}
export interface ServerHealthResult {
    checkedAt: string;
    containers: {
        containerCount: number;
        serviceCount: number;
    };
    resources: {
        memTotalBytes: number;
        memUsedBytes: number;
        cpuCount: number;
    };
    inotify: {
        maxWatches: number;
        maxInstances: number;
        maxQueuedEvents: number;
        currentInstances: number;
        persisted: boolean;
    };
    disk: {
        totalBytes: number;
        usedBytes: number;
    };
    dockerNetworks: {
        count: number;
        addressPools: unknown | null;
        /** Per-network IP utilization, including reserved networks like aether-mailer-network */
        usage: NetworkIpUsage[];
        /** Set when `usage` couldn't be read, so the UI can tell that apart from "no networks" */
        usageError?: string;
    };
    daemonErrors: string[];
    /** The window actually passed to `journalctl --since`, computed on the target machine's clock */
    daemonLogsWindow: {
        fromEpoch: number;
        toEpoch: number;
    } | null;
    reservation: {
        memoryReservedBytes: number;
        cpuReservedNanoCpus: number;
        appCount: number;
        unsupportedComposeCount: number;
    } | null;
    error?: string;
}
/** Usable host addresses in a subnet, excluding network + broadcast. Null if the subnet is missing/invalid. */
export declare const getSubnetCapacity: (subnet: string | undefined) => number | null;
export declare const getReservationSummary: (orgId: string, serverId?: string) => Promise<{
    memoryReservedBytes: number;
    cpuReservedNanoCpus: number;
    appCount: number;
    unsupportedComposeCount: number;
}>;
export declare const getServerHealth: (orgId: string, serverId?: string, sinceHours?: number) => Promise<ServerHealthResult>;
