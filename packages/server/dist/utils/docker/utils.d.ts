import type { Compose } from "../../services/compose.js";
import type { ContainerInfo, ResourceRequirements } from "dockerode";
import type { ApplicationNested } from "../builders/index.js";
import type { LibsqlNested } from "../databases/libsql.js";
import type { MariadbNested } from "../databases/mariadb.js";
import type { MongoNested } from "../databases/mongo.js";
import type { MysqlNested } from "../databases/mysql.js";
import type { PostgresNested } from "../databases/postgres.js";
import type { RedisNested } from "../databases/redis.js";
interface RegistryAuth {
    username: string;
    password: string;
    registryUrl: string;
}
export declare const pullImage: (dockerImage: string, onData?: (data: any) => void, authConfig?: Partial<RegistryAuth>) => Promise<void>;
export declare const pullRemoteImage: (dockerImage: string, serverId: string, onData?: (data: any) => void, authConfig?: Partial<RegistryAuth>) => Promise<void>;
export declare const containerExists: (containerName: string) => Promise<boolean>;
export declare const stopService: (appName: string) => Promise<unknown>;
export declare const stopServiceRemote: (serverId: string, appName: string) => Promise<unknown>;
export declare const getContainerByName: (name: string) => Promise<ContainerInfo>;
/**
 * Docker commands sent using this method are held in a hold when Docker is busy.
 *
 * https://github.com/skygenesisenterprise/aether-mailer/pull/3064
 */
export declare const dockerSafeExec: (exec: string) => string;
export declare const cleanupContainers: (serverId?: string) => Promise<void>;
export declare const cleanupImages: (serverId?: string) => Promise<void>;
export declare const cleanupVolumes: (serverId?: string) => Promise<void>;
export declare const cleanupBuilders: (serverId?: string) => Promise<void>;
export declare const cleanupSystem: (serverId?: string) => Promise<void>;
export interface DockerDiskUsageItem {
    type: string;
    totalCount: number;
    active: number;
    size: string;
    reclaimable: string;
    sizeBytes: number;
}
/**
 * Drop cached Docker disk usage so the next read reflects a cleanup that just
 * ran. Call this from every prune/cleanup path.
 */
export declare const invalidateDockerDiskUsageCache: (serverId?: string) => void;
export declare const getDockerDiskUsage: (serverId?: string) => Promise<DockerDiskUsageItem[]>;
export interface DockerBuildCacheItem {
    id: string;
    type: string;
    description: string;
    size: string;
    sizeBytes: number;
    createdSince: string;
    lastUsedSince: string;
    usageCount: number;
    shared: boolean;
    inUse: boolean;
}
export declare const getBuildCache: (serverId?: string) => Promise<DockerBuildCacheItem[]>;
export declare const cleanupAll: (serverId?: string) => Promise<void>;
export declare const cleanupAllBackground: (serverId?: string) => Promise<{
    status: string;
    message: string;
}>;
export declare const startService: (appName: string) => Promise<void>;
export declare const startServiceRemote: (serverId: string, appName: string) => Promise<void>;
export declare const removeService: (appName: string, serverId?: string | null, _deleteVolumes?: boolean) => Promise<unknown>;
export declare const prepareEnvironmentVariables: (serviceEnv: string | null, projectEnv?: string | null, environmentEnv?: string | null) => string[];
export declare const prepareEnvironmentVariablesForShell: (serviceEnv: string | null, projectEnv?: string | null, environmentEnv?: string | null) => string[];
export declare const prepareEnvironmentVariablesForFile: (serviceEnv: string | null, projectEnv?: string | null, environmentEnv?: string | null) => string[];
export declare const parseEnvironmentKeyValuePair: (pair: string) => [string, string];
export declare const getEnvironmentVariablesObject: (input: string | null, projectEnv?: string | null, environmentEnv?: string | null) => Record<string, string>;
export declare const generateVolumeMounts: (mounts: ApplicationNested["mounts"]) => {
    Type: "volume";
    Source: string;
    Target: string;
}[];
type Resources = {
    memoryLimit: string | null;
    memoryReservation: string | null;
    cpuLimit: string | null;
    cpuReservation: string | null;
};
export declare const calculateResources: ({ memoryLimit, memoryReservation, cpuLimit, cpuReservation, }: Resources) => ResourceRequirements;
export declare const generateConfigContainer: (application: Partial<ApplicationNested>) => {
    HealthCheck?: import("../../db/index.js").HealthCheckSwarm | undefined;
    RestartPolicy?: import("../../db/index.js").RestartPolicySwarm | undefined;
    Placement: import("../../db/index.js").PlacementSwarm;
    Labels?: import("../../db/index.js").LabelsSwarm | undefined;
    Mode: import("../../db/index.js").ServiceModeSwarm;
    RollbackConfig: import("../../db/index.js").UpdateConfigSwarm;
    UpdateConfig: import("../../db/index.js").UpdateConfigSwarm;
    StopGracePeriod?: number | undefined;
    EndpointSpec?: {
        Mode?: string | undefined;
        Ports: {
            Protocol: "tcp" | "udp" | "sctp";
            TargetPort: number;
            PublishedPort: number;
            PublishMode: "ingress" | "host";
        }[];
    } | undefined;
    Ulimits?: import("../../db/index.js").UlimitsSwarm | undefined;
};
export declare const generateBindMounts: (mounts: ApplicationNested["mounts"]) => {
    Type: "bind";
    Source: string;
    Target: string;
}[];
export declare const generateFileMounts: (appName: string, service: ApplicationNested | LibsqlNested | MongoNested | MariadbNested | MysqlNested | PostgresNested | RedisNested) => {
    Type: "bind";
    Source: string;
    Target: string;
}[];
export declare const createFile: (outputPath: string, filePath: string, content: string) => Promise<void>;
export declare const encodeBase64: (content: string) => string;
export declare const getCreateFileCommand: (outputPath: string, filePath: string, content: string) => string;
export declare const getServiceContainer: (appName: string, serverId?: string | null) => Promise<ContainerInfo | null>;
export declare const getComposeContainer: (compose: Compose, serviceName: string) => Promise<ContainerInfo | null>;
type ServiceHealthStatus = {
    status: "healthy" | "unhealthy";
    message?: string;
};
export declare class ServiceConvergenceError extends Error {
}
export declare const waitForSwarmServiceConvergence: (appName: string, serverId?: string | null, options?: {
    timeoutMs?: number;
    intervalMs?: number;
}) => Promise<void>;
export declare const checkPostgresHealth: () => Promise<ServiceHealthStatus>;
export declare const checkTraefikHealth: () => Promise<ServiceHealthStatus>;
export {};
