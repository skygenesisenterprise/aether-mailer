import { type apiCreateServer, server } from "../db/schema/index.js";
import type { z } from "zod";
export type Server = typeof server.$inferSelect;
export declare const createServer: (input: z.infer<typeof apiCreateServer>, organizationId: string) => Promise<{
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
}>;
export declare const findServerById: (serverId: string) => Promise<{
    appName: string;
    buildsConcurrency: number;
    command: string;
    createdAt: string;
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
    sshKey: {
        createdAt: string;
        description: string | null;
        lastUsedAt: string | null;
        name: string;
        organizationId: string;
        privateKey: string;
        publicKey: string;
        sshKeyId: string;
    } | null;
    sshKeyId: string | null;
    username: string;
}>;
/**
 * Removes the SSH private key material from a server record before it is sent
 * to a client. `findServerById` eagerly loads the `sshKey` relation (needed for
 * server-side SSH operations), but the private key must never leave the server:
 * no client feature consumes it, and returning it exposed it to any member with
 * only `server:read`. Server-side callers keep using `findServerById` directly.
 */
export declare const redactServerSshKey: <T extends {
    sshKey?: {
        privateKey: string;
    } | null;
}>(serverRecord: T) => T;
export declare const findServersByUserId: (userId: string) => Promise<{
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
}[]>;
export declare const deleteServer: (serverId: string) => Promise<{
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
} | undefined>;
export interface SshPasswordConnection {
    host: string;
    port: number;
    username: string;
    password: string;
}
/**
 * Verifies password-based SSH connectivity and resolves the account
 * privileges without changing anything on the server.
 */
export declare const testSshConnectionWithPassword: ({ host, port, username, password, }: SshPasswordConnection) => Promise<{
    hostKey: import("../index.js").SshHostKeyFingerprint | undefined;
    privilege: import("../index.js").SshPrivilege;
}>;
/**
 * Installs Aether Mailer's public key on the server. Delegates to the dedicated SSH
 * provisioning layer, which validates the account can manage its own SSH
 * configuration (root or passwordless sudo) and makes the installation
 * idempotent.
 */
export declare const installSshKeyWithPassword: ({ host, port, username, password, publicKey, }: SshPasswordConnection & {
    publicKey: string;
}) => Promise<void>;
export declare const removeSshKeyWithPassword: ({ host, port, username, password, publicKey, }: SshPasswordConnection & {
    publicKey: string;
}) => Promise<void>;
/**
 * Opens a second, key-based SSH connection to confirm the installed key grants
 * access before the server is persisted as manageable.
 */
export declare const verifySshKeyConnection: ({ host, port, username, privateKey, }: {
    host: string;
    port: number;
    username: string;
    privateKey: string;
}) => Promise<import("../index.js").SshHostKeyFingerprint | undefined>;
export declare const haveActiveServices: (serverId: string) => Promise<boolean>;
export declare const SERVICE_TYPES_BY_SERVER: readonly [{
    readonly type: "application";
    readonly relation: "applications";
    readonly idColumn: "applicationId";
}, {
    readonly type: "compose";
    readonly relation: "compose";
    readonly idColumn: "composeId";
}, {
    readonly type: "postgres";
    readonly relation: "postgres";
    readonly idColumn: "postgresId";
}, {
    readonly type: "mysql";
    readonly relation: "mysql";
    readonly idColumn: "mysqlId";
}, {
    readonly type: "mariadb";
    readonly relation: "mariadb";
    readonly idColumn: "mariadbId";
}, {
    readonly type: "mongo";
    readonly relation: "mongo";
    readonly idColumn: "mongoId";
}, {
    readonly type: "redis";
    readonly relation: "redis";
    readonly idColumn: "redisId";
}, {
    readonly type: "libsql";
    readonly relation: "libsql";
    readonly idColumn: "libsqlId";
}];
export interface ServerService {
    id: string;
    type: (typeof SERVICE_TYPES_BY_SERVER)[number]["type"];
    name: string;
    projectId: string;
    projectName: string;
    environmentId: string;
    environmentName: string;
    url: string;
}
export declare const getServicesByServerId: (serverId: string) => Promise<ServerService[]>;
export declare const updateServerById: (serverId: string, serverData: Partial<Server>) => Promise<{
    serverId: string;
    name: string;
    description: string | null;
    ipAddress: string;
    port: number;
    username: string;
    appName: string;
    enableDockerCleanup: boolean;
    buildsConcurrency: number;
    createdAt: string;
    organizationId: string;
    serverStatus: "active" | "inactive";
    serverType: "build" | "deploy";
    command: string;
    sshKeyId: string | null;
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
} | undefined>;
export declare const getAllServers: () => Promise<{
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
}[]>;
export declare const getAccessibleServerIds: (session: {
    userId: string;
    activeOrganizationId: string;
}) => Promise<Set<string>>;
