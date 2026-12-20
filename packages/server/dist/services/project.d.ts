import { type apiCreateProject, projects } from "../db/schema/index.js";
import type { z } from "zod";
export type Project = typeof projects.$inferSelect;
export declare const createProject: (input: z.infer<typeof apiCreateProject>, organizationId: string) => Promise<{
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
    environment: {
        createdAt: string;
        description: string | null;
        env: string;
        environmentId: string;
        isDefault: boolean;
        name: string;
        projectId: string;
    };
}>;
export declare const serviceColumns: {
    readonly name: true;
    readonly description: true;
    readonly appName: true;
    readonly createdAt: true;
    readonly serverId: true;
    readonly applicationStatus: true;
};
export declare const findProjectById: (projectId: string) => Promise<{
    cpuLimit: string | null;
    cpuReservation: string | null;
    createdAt: string;
    description: string | null;
    env: string;
    environments: {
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
            name: string;
            server: {
                name: string;
            } | null;
            serverId: string | null;
        }[];
        createdAt: string;
        description: string | null;
        env: string;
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
        projectId: string;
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
    }[];
    memoryLimit: string | null;
    memoryReservation: string | null;
    name: string;
    organizationId: string;
    projectId: string;
    projectTags: {
        id: string;
        projectId: string;
        tag: {
            color: string | null;
            createdAt: string;
            name: string;
            organizationId: string;
            tagId: string;
        };
        tagId: string;
    }[];
}>;
export declare const deleteProject: (projectId: string) => Promise<{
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
} | undefined>;
export declare const updateProjectById: (projectId: string, projectData: Partial<Project>) => Promise<{
    projectId: string;
    name: string;
    description: string | null;
    createdAt: string;
    organizationId: string;
    env: string;
    cpuLimit: string | null;
    cpuReservation: string | null;
    memoryLimit: string | null;
    memoryReservation: string | null;
} | undefined>;
export declare const validUniqueServerAppName: (appName: string) => Promise<boolean>;
