import { type apiCreateEnvironment, type apiDuplicateEnvironment, environments } from "../db/schema/index.js";
import type { z } from "zod";
export type Environment = typeof environments.$inferSelect;
export declare const createEnvironment: (input: z.infer<typeof apiCreateEnvironment>) => Promise<{
    createdAt: string;
    description: string | null;
    env: string;
    environmentId: string;
    isDefault: boolean;
    name: string;
    projectId: string;
}>;
export declare const findEnvironmentById: (environmentId: string) => Promise<{
    applications: {
        applicationId: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        icon: string | null;
        isolatedNetwork: boolean;
        name: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
    compose: {
        composeId: string;
        composeStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        icon: string | null;
        name: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
    description: string | null;
    env: string;
    environmentId: string;
    gameServers: {
        createdAt: string;
        description: string | null;
        gameServerId: string;
        gameServerStatus: "done" | "error" | "idle" | "running";
        gameType: "minecraft";
        name: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
        variant: "paper";
    }[];
    isDefault: boolean;
    libsql: {
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        libsqlId: string;
        name: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
    mariadb: {
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        mariadbId: string;
        name: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
    mongo: {
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        mongoId: string;
        name: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
    mysql: {
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        mysqlId: string;
        name: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
    name: string;
    postgres: {
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        name: string;
        postgresId: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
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
    redis: {
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        name: string;
        redisId: string;
        server: {
            name: string;
            serverId: string;
        } | null;
        serverId: string | null;
    }[];
}>;
export declare const findEnvironmentsByProjectId: (projectId: string) => Promise<{
    applications: {
        appName: string;
        applicationId: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        icon: string | null;
        name: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
    compose: {
        appName: string;
        composeId: string;
        composeStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        icon: string | null;
        name: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
    description: string | null;
    environmentId: string;
    gameServers: {
        appName: string;
        createdAt: string;
        description: string | null;
        gameServerId: string;
        gameServerStatus: "done" | "error" | "idle" | "running";
        gameType: "minecraft";
        name: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
        variant: "paper";
    }[];
    isDefault: boolean;
    libsql: {
        appName: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        libsqlId: string;
        name: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
    mariadb: {
        appName: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        mariadbId: string;
        name: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
    mongo: {
        appName: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        mongoId: string;
        name: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
    mysql: {
        appName: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        mysqlId: string;
        name: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
    name: string;
    postgres: {
        appName: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        name: string;
        postgresId: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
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
    redis: {
        appName: string;
        applicationStatus: "done" | "error" | "idle" | "running";
        createdAt: string;
        description: string | null;
        name: string;
        redisId: string;
        server: {
            name: string;
        } | null;
        serverId: string | null;
    }[];
}[]>;
export declare const deleteEnvironment: (environmentId: string) => Promise<{
    createdAt: string;
    description: string | null;
    env: string;
    environmentId: string;
    isDefault: boolean;
    name: string;
    projectId: string;
} | undefined>;
export declare const updateEnvironmentById: (environmentId: string, environmentData: Partial<Environment>) => Promise<{
    environmentId: string;
    name: string;
    description: string | null;
    createdAt: string;
    env: string;
    projectId: string;
    isDefault: boolean;
} | undefined>;
export declare const duplicateEnvironment: (input: z.infer<typeof apiDuplicateEnvironment>) => Promise<{
    createdAt: string;
    description: string | null;
    env: string;
    environmentId: string;
    isDefault: boolean;
    name: string;
    projectId: string;
}>;
interface EnvironmentWithServices {
    applications: {
        applicationId: string;
    }[];
    compose: {
        composeId: string;
    }[];
    gameServers: {
        gameServerId: string;
    }[];
    libsql: {
        libsqlId: string;
    }[];
    mariadb: {
        mariadbId: string;
    }[];
    mongo: {
        mongoId: string;
    }[];
    mysql: {
        mysqlId: string;
    }[];
    postgres: {
        postgresId: string;
    }[];
    redis: {
        redisId: string;
    }[];
}
export declare const filterEnvironmentServices: <T extends EnvironmentWithServices>(environment: T, accessedServices: string[]) => T;
export declare const createProductionEnvironment: (projectId: string) => Promise<{
    createdAt: string;
    description: string | null;
    env: string;
    environmentId: string;
    isDefault: boolean;
    name: string;
    projectId: string;
}>;
export {};
