import { type apiCreateMount, mounts, type ServiceType } from "../db/schema/index.js";
import type { z } from "zod";
export type Mount = typeof mounts.$inferSelect;
export declare const createMount: (input: z.infer<typeof apiCreateMount>) => Promise<{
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
}>;
export declare const createFileMount: (mountId: string) => Promise<void>;
export declare const findMountById: (mountId: string) => Promise<{
    application: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    applicationId: string | null;
    compose: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    composeId: string | null;
    content: string | null;
    filePath: string | null;
    gameServerId: string | null;
    hostPath: string | null;
    libsql: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    libsqlId: string | null;
    mariadb: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    mariadbId: string | null;
    mongo: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    mongoId: string | null;
    mountId: string;
    mountPath: string;
    mysql: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    mysqlId: string | null;
    postgres: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    postgresId: string | null;
    redis: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    redisId: string | null;
    serviceType: "application" | "compose" | "game-server" | "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis";
    type: "bind" | "file" | "volume";
    volumeName: string | null;
}>;
export declare const findMountOrganizationId: (mountId: string) => Promise<string | null>;
export declare const updateMount: (mountId: string, mountData: Partial<Mount>) => Promise<{
    application: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    applicationId: string | null;
    compose: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    composeId: string | null;
    content: string | null;
    filePath: string | null;
    gameServerId: string | null;
    hostPath: string | null;
    libsql: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    libsqlId: string | null;
    mariadb: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    mariadbId: string | null;
    mongo: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    mongoId: string | null;
    mountId: string;
    mountPath: string;
    mysql: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    mysqlId: string | null;
    postgres: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    postgresId: string | null;
    redis: {
        appName: string;
        environment: {
            project: {
                organizationId: string;
            };
        };
        serverId: string | null;
    } | null;
    redisId: string | null;
    serviceType: "application" | "compose" | "game-server" | "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis";
    type: "bind" | "file" | "volume";
    volumeName: string | null;
}>;
export declare const findMountsByApplicationId: (serviceId: string, serviceType: ServiceType) => Promise<{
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
}[]>;
export declare const deleteMount: (mountId: string) => Promise<{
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
export declare const updateFileMount: (mountId: string) => Promise<void>;
export declare const deleteFileMount: (mountId: string) => Promise<void>;
export declare const getBaseFilesPath: (mountId: string) => Promise<string>;
type MountNested = Awaited<ReturnType<typeof findMountById>>;
export declare const getServerId: (mount: MountNested) => Promise<string | null>;
export {};
