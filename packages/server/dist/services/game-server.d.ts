import { type apiCreateGameServer, type apiCreateGameServerPort, type apiUpdateGameServerPort, gameServers } from "../db/schema/index.js";
import type { z } from "zod";
import { type ResourceLimits } from "./project-quota.js";
export type GameServer = typeof gameServers.$inferSelect;
/**
 * Validates a game server configuration against its project quota. Game
 * servers declare CPU/memory limits like applications, so they participate in
 * the same logical quota as the other resource services.
 */
export declare const assertGameServerQuota: ({ projectId, gameServerId, current, changes, }: {
    projectId: string;
    gameServerId: string;
    current: ResourceLimits;
    changes: ResourceLimits;
}) => Promise<void>;
export declare const createGameServer: (input: z.infer<typeof apiCreateGameServer>, options?: {
    acceptedByUserId?: string;
}) => Promise<{
    appName: string;
    cpuLimit: string | null;
    cpuReservation: string | null;
    createdAt: string;
    dataVolumeName: string;
    description: string | null;
    difficulty: string;
    env: string | null;
    environmentId: string;
    eulaAccepted: boolean;
    eulaAcceptedAt: string | null;
    eulaAcceptedBy: string | null;
    gameServerId: string;
    gameServerStatus: "done" | "error" | "idle" | "running";
    gameType: "minecraft";
    gamemode: string;
    image: string;
    maxPlayers: number;
    memoryLimit: string;
    memoryReservation: string | null;
    motd: string | null;
    name: string;
    onlineMode: boolean;
    rconPassword: string | null;
    rconPort: number;
    resolvedVersion: string | null;
    serverId: string | null;
    settings: Record<string, unknown> | null;
    variant: "paper";
    version: string;
    whitelistEnabled: boolean;
}>;
export declare const findGameServerById: (gameServerId: string) => Promise<{
    appName: string;
    cpuLimit: string | null;
    cpuReservation: string | null;
    createdAt: string;
    dataVolumeName: string;
    deployments: {
        applicationId: string | null;
        backupId: string | null;
        buildServerId: string | null;
        composeId: string | null;
        createdAt: string;
        deploymentId: string;
        description: string | null;
        errorMessage: string | null;
        finishedAt: string | null;
        gameServerId: string | null;
        isPreviewDeployment: boolean | null;
        logPath: string;
        pid: string | null;
        previewDeploymentId: string | null;
        rollbackId: string | null;
        scheduleId: string | null;
        serverId: string | null;
        startedAt: string | null;
        status: "cancelled" | "done" | "error" | "running" | null;
        title: string;
        volumeBackupId: string | null;
    }[];
    description: string | null;
    difficulty: string;
    env: string | null;
    environment: {
        createdAt: string;
        description: string | null;
        env: string;
        environmentId: string;
        isDefault: boolean;
        name: string;
        project: {
            cpuLimit: string | null;
            cpuReservation: string | null;
            createdAt: string;
            description: string | null;
            env: string;
            memoryLimit: string | null;
            memoryReservation: string | null;
            name: string;
            organizationId: string;
            projectId: string;
        };
        projectId: string;
    };
    environmentId: string;
    eulaAccepted: boolean;
    eulaAcceptedAt: string | null;
    eulaAcceptedBy: string | null;
    gameServerId: string;
    gameServerStatus: "done" | "error" | "idle" | "running";
    gameType: "minecraft";
    gamemode: string;
    image: string;
    maxPlayers: number;
    memoryLimit: string;
    memoryReservation: string | null;
    motd: string | null;
    mounts: {
        applicationId: string | null;
        composeId: string | null;
        content: string | null;
        filePath: string | null;
        gameServerId: string | null;
        hostPath: string | null;
        libsqlId: string | null;
        mariadbId: string | null;
        mongoId: string | null;
        mountId: string;
        mountPath: string;
        mysqlId: string | null;
        postgresId: string | null;
        redisId: string | null;
        serviceType: "application" | "compose" | "game-server" | "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis";
        type: "bind" | "file" | "volume";
        volumeName: string | null;
    }[];
    name: string;
    onlineMode: boolean;
    ports: {
        applicationId: string | null;
        gameServerId: string | null;
        portId: string;
        protocol: "tcp" | "udp";
        publishMode: "host" | "ingress";
        publishedPort: number;
        targetPort: number;
    }[];
    rconPassword: string | null;
    rconPort: number;
    resolvedVersion: string | null;
    server: {
        appName: string;
        buildsConcurrency: number;
        command: string;
        createdAt: string;
        description: string | null;
        enableDockerCleanup: boolean;
        ipAddress: string;
        metricsConfig: {
            server: {
                type: "Aether Mailer" | "Remote";
                refreshRate: number;
                port: number;
                token: string;
                urlCallback: string;
                retentionDays: number;
                cronJob: string;
                thresholds: {
                    cpu: number;
                    memory: number;
                };
            };
            containers: {
                refreshRate: number;
                services: {
                    include: string[];
                    exclude: string[];
                };
            };
        };
        name: string;
        organizationId: string;
        port: number;
        serverId: string;
        serverStatus: "active" | "inactive";
        serverType: "build" | "deploy";
        sshKeyId: string | null;
        username: string;
    } | null;
    serverId: string | null;
    settings: Record<string, unknown> | null;
    variant: "paper";
    version: string;
    volumeBackups: {
        appName: string;
        applicationId: string | null;
        composeId: string | null;
        createdAt: string;
        cronExpression: string;
        destinationId: string;
        enabled: boolean | null;
        gameServerId: string | null;
        keepLatestCount: number | null;
        libsqlId: string | null;
        mariadbId: string | null;
        mongoId: string | null;
        mysqlId: string | null;
        name: string;
        postgresId: string | null;
        prefix: string;
        redisId: string | null;
        serviceName: string | null;
        serviceType: "application" | "compose" | "game-server" | "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis";
        turnOff: boolean;
        volumeBackupId: string;
        volumeName: string;
    }[];
    whitelistEnabled: boolean;
}>;
export declare const findGameServersByServerId: (serverId: string) => Promise<{
    appName: string;
    cpuLimit: string | null;
    cpuReservation: string | null;
    createdAt: string;
    dataVolumeName: string;
    description: string | null;
    difficulty: string;
    env: string | null;
    environmentId: string;
    eulaAccepted: boolean;
    eulaAcceptedAt: string | null;
    eulaAcceptedBy: string | null;
    gameServerId: string;
    gameServerStatus: "done" | "error" | "idle" | "running";
    gameType: "minecraft";
    gamemode: string;
    image: string;
    maxPlayers: number;
    memoryLimit: string;
    memoryReservation: string | null;
    motd: string | null;
    name: string;
    onlineMode: boolean;
    ports: {
        applicationId: string | null;
        gameServerId: string | null;
        portId: string;
        protocol: "tcp" | "udp";
        publishMode: "host" | "ingress";
        publishedPort: number;
        targetPort: number;
    }[];
    rconPassword: string | null;
    rconPort: number;
    resolvedVersion: string | null;
    serverId: string | null;
    settings: Record<string, unknown> | null;
    variant: "paper";
    version: string;
    whitelistEnabled: boolean;
}[]>;
export declare const updateGameServer: (gameServerId: string, data: Partial<Omit<GameServer, "gameServerId">>) => Promise<{
    gameServerId: string;
    name: string;
    appName: string;
    description: string | null;
    environmentId: string;
    serverId: string | null;
    gameType: "minecraft";
    variant: "paper";
    version: string;
    resolvedVersion: string | null;
    image: string;
    memoryLimit: string;
    memoryReservation: string | null;
    cpuLimit: string | null;
    cpuReservation: string | null;
    rconPort: number;
    motd: string | null;
    difficulty: string;
    gamemode: string;
    maxPlayers: number;
    onlineMode: boolean;
    whitelistEnabled: boolean;
    settings: Record<string, unknown> | null;
    eulaAccepted: boolean;
    eulaAcceptedAt: string | null;
    eulaAcceptedBy: string | null;
    rconPassword: string | null;
    env: string | null;
    dataVolumeName: string;
    gameServerStatus: "done" | "error" | "idle" | "running";
    createdAt: string;
}>;
export declare const acceptGameServerEula: ({ gameServerId, userId, }: {
    gameServerId: string;
    userId: string;
}) => Promise<{
    gameServerId: string;
    name: string;
    appName: string;
    description: string | null;
    environmentId: string;
    serverId: string | null;
    gameType: "minecraft";
    variant: "paper";
    version: string;
    resolvedVersion: string | null;
    image: string;
    memoryLimit: string;
    memoryReservation: string | null;
    cpuLimit: string | null;
    cpuReservation: string | null;
    rconPort: number;
    motd: string | null;
    difficulty: string;
    gamemode: string;
    maxPlayers: number;
    onlineMode: boolean;
    whitelistEnabled: boolean;
    settings: Record<string, unknown> | null;
    eulaAccepted: boolean;
    eulaAcceptedAt: string | null;
    eulaAcceptedBy: string | null;
    rconPassword: string | null;
    env: string | null;
    dataVolumeName: string;
    gameServerStatus: "done" | "error" | "idle" | "running";
    createdAt: string;
}>;
/**
 * Creates the deployment row, writes the env file next to the container
 * config and runs `docker run` on the target server (or locally).
 */
export declare const deployGameServer: ({ gameServerId, title, description, }: {
    gameServerId: string;
    title?: string;
    description?: string;
}) => Promise<{
    applicationId: string | null;
    backupId: string | null;
    buildServerId: string | null;
    composeId: string | null;
    createdAt: string;
    deploymentId: string;
    description: string | null;
    errorMessage: string | null;
    finishedAt: string | null;
    gameServerId: string | null;
    isPreviewDeployment: boolean | null;
    logPath: string;
    pid: string | null;
    previewDeploymentId: string | null;
    rollbackId: string | null;
    scheduleId: string | null;
    serverId: string | null;
    startedAt: string | null;
    status: "cancelled" | "done" | "error" | "running" | null;
    title: string;
    volumeBackupId: string | null;
}>;
export declare const startGameServer: (gameServerId: string) => Promise<boolean>;
export declare const stopGameServer: (gameServerId: string) => Promise<boolean>;
export declare const restartGameServer: (gameServerId: string) => Promise<boolean>;
export declare const removeGameServer: (gameServer: Pick<GameServer, "appName" | "serverId" | "dataVolumeName">, deleteVolumes: boolean) => Promise<boolean>;
export declare const sendGameServerCommand: ({ gameServerId, command, }: {
    gameServerId: string;
    command: string;
}) => Promise<{
    stdout: string;
    stderr: string;
}>;
export declare const getGameServerLogs: (gameServerId: string, tail?: number) => Promise<string>;
export declare const getGameServerStats: (gameServerId: string) => Promise<{
    cpu: any;
    memory: any;
    disk: any;
    network: any;
    block: any;
}>;
export declare const findGameServerPorts: (gameServerId: string) => Promise<{
    applicationId: string | null;
    gameServerId: string | null;
    portId: string;
    protocol: "tcp" | "udp";
    publishMode: "host" | "ingress";
    publishedPort: number;
    targetPort: number;
}[]>;
export declare const createGameServerPort: (input: z.infer<typeof apiCreateGameServerPort>) => Promise<{
    applicationId: string | null;
    gameServerId: string | null;
    portId: string;
    protocol: "tcp" | "udp";
    publishMode: "host" | "ingress";
    publishedPort: number;
    targetPort: number;
}>;
export declare const updateGameServerPort: ({ gameServerId, ...input }: z.infer<typeof apiUpdateGameServerPort> & {
    gameServerId: string;
}) => Promise<{
    portId: string;
    publishedPort: number;
    publishMode: "host" | "ingress";
    targetPort: number;
    protocol: "tcp" | "udp";
    applicationId: string | null;
    gameServerId: string | null;
}>;
export declare const removeGameServerPort: ({ gameServerId, portId, }: {
    gameServerId: string;
    portId: string;
}) => Promise<{
    applicationId: string | null;
    gameServerId: string | null;
    portId: string;
    protocol: "tcp" | "udp";
    publishMode: "host" | "ingress";
    publishedPort: number;
    targetPort: number;
}>;
/**
 * Ensures the default `/data` volume mount row exists. Volume backups and the
 * server transfer flow rely on mount rows to know which volumes belong to a
 * service.
 */
export declare const ensureGameServerDataMount: (gameServerId: string) => Promise<{
    applicationId: string | null;
    composeId: string | null;
    content: string | null;
    filePath: string | null;
    gameServerId: string | null;
    hostPath: string | null;
    libsqlId: string | null;
    mariadbId: string | null;
    mongoId: string | null;
    mountId: string;
    mountPath: string;
    mysqlId: string | null;
    postgresId: string | null;
    redisId: string | null;
    serviceType: "application" | "compose" | "game-server" | "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis";
    type: "bind" | "file" | "volume";
    volumeName: string | null;
} | undefined>;
/**
 * Rewrites the env file without starting the container. Used by updates that
 * change gameplay settings: the new values apply on the next restart.
 */
export declare const writeGameServerEnvFile: (gameServerId: string) => Promise<string>;
