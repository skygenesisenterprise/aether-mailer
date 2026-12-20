import { type apiCreateDeployment, type apiCreateDeploymentBackup, type apiCreateDeploymentCompose, type apiCreateDeploymentGameServer, type apiCreateDeploymentPreview, type apiCreateDeploymentSchedule, type apiCreateDeploymentServer, type apiCreateDeploymentVolumeBackup, deployments } from "../db/schema/index.js";
import type { z } from "zod";
import { type Application } from "./application.js";
import { type Compose } from "./compose.js";
import { type PreviewDeployment } from "./preview-deployment.js";
import { type Server } from "./server.js";
export type ServicePath = {
    href: string | null;
    label: string;
};
export declare function resolveServicePath(orgId: string, data: Record<string, unknown>): Promise<ServicePath>;
export type Deployment = typeof deployments.$inferSelect;
export declare const findDeploymentById: (deploymentId: string) => Promise<{
    application: {
        appName: string;
        applicationId: string;
        name: string;
        serverId: string | null;
    } | null;
    applicationId: string | null;
    backupId: string | null;
    buildServerId: string | null;
    compose: {
        appName: string;
        composeId: string;
        name: string;
        serverId: string | null;
    } | null;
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
    schedule: {
        appName: string;
        applicationId: string | null;
        command: string;
        composeId: string | null;
        createdAt: string;
        cronExpression: string;
        description: string | null;
        enabled: boolean;
        name: string;
        organizationId: string | null;
        scheduleId: string;
        scheduleType: "application" | "compose" | "aether-mailer-server" | "server";
        script: string | null;
        serverId: string | null;
        serviceName: string | null;
        shellType: "bash" | "sh";
        timezone: string | null;
    } | null;
    scheduleId: string | null;
    serverId: string | null;
    startedAt: string | null;
    status: "cancelled" | "done" | "error" | "running" | null;
    title: string;
    volumeBackupId: string | null;
}>;
export declare const findDeploymentByApplicationId: (applicationId: string) => Promise<{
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
/**
 * Last `tail` lines of a deployment's build log.
 *
 * Shared by the dashboard (`deployment.readLogs`) and the CI/CD API so both show
 * the same output for the same deployment, including for remote build servers
 * where the log only exists on that machine.
 */
export declare const readDeploymentLogs: (deployment: Awaited<ReturnType<typeof findDeploymentById>>, tail: number) => Promise<string>;
export declare const createDeployment: (deployment: Omit<z.infer<typeof apiCreateDeployment>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
export declare const createDeploymentPreview: (deployment: Omit<z.infer<typeof apiCreateDeploymentPreview>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
export declare const createDeploymentCompose: (deployment: Omit<z.infer<typeof apiCreateDeploymentCompose>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
/**
 * Creates the deployment row and log file for a game server deploy. Kept here
 * next to the other deployment creators so log retention (`removeLastTenDeployments`)
 * and the log path layout stay consistent.
 */
export declare const createDeploymentGameServer: (deployment: Omit<z.infer<typeof apiCreateDeploymentGameServer>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
export declare const createDeploymentBackup: (deployment: Omit<z.infer<typeof apiCreateDeploymentBackup>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
export declare const createDeploymentSchedule: (deployment: Omit<z.infer<typeof apiCreateDeploymentSchedule>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
export declare const createDeploymentVolumeBackup: (deployment: Omit<z.infer<typeof apiCreateDeploymentVolumeBackup>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
export declare const removeDeployment: (deploymentId: string) => Promise<{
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
} | null>;
export declare const removeDeploymentsByApplicationId: (applicationId: string) => Promise<void>;
export declare const removeDeployments: (application: Application) => Promise<void>;
export declare const removeDeploymentsByPreviewDeploymentId: (previewDeployment: PreviewDeployment, serverId: string | null) => Promise<void>;
export declare const removeDeploymentsByComposeId: (compose: Compose) => Promise<void>;
export declare const removeDeploymentsByGameServerId: (gameServer: {
    gameServerId: string;
    appName: string;
    serverId: string | null;
}) => Promise<void>;
export declare const findAllDeploymentsByGameServerId: (gameServerId: string) => Promise<{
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
}[]>;
export declare const findAllDeploymentsByApplicationId: (applicationId: string) => Promise<{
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
}[]>;
export declare const findAllDeploymentsByComposeId: (composeId: string) => Promise<{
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
}[]>;
/**
 * All deployments for applications and compose in the org.
 * Pass accessedServices for members (only those services), null for owner/admin.
 */
export declare const findAllDeploymentsCentralized: (orgId: string, accessedServices: string[] | null) => Promise<{
    application: {
        appName: string;
        applicationId: string;
        buildServer: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
        environment: {
            environmentId: string;
            name: string;
            project: {
                name: string;
                projectId: string;
            };
        };
        icon: string | null;
        name: string;
        server: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
    } | null;
    applicationId: string | null;
    backupId: string | null;
    buildServer: {
        name: string;
        serverId: string;
        serverType: "build" | "deploy";
    } | null;
    buildServerId: string | null;
    compose: {
        appName: string;
        composeId: string;
        environment: {
            environmentId: string;
            name: string;
            project: {
                name: string;
                projectId: string;
            };
        };
        icon: string | null;
        name: string;
        server: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
    } | null;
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
    server: {
        name: string;
        serverId: string;
        serverType: "build" | "deploy";
    } | null;
    serverId: string | null;
    startedAt: string | null;
    status: "cancelled" | "done" | "error" | "running" | null;
    title: string;
    volumeBackupId: string | null;
}[]>;
export declare const findDeploymentsCentralizedPage: (orgId: string, accessedServices: string[] | null, input: {
    offset: number;
    limit: number;
    status?: "running" | "done" | "error" | "cancelled";
    type?: "application" | "compose";
    search?: string;
    sortOrder: "newest" | "oldest";
}) => Promise<{
    items: {
        application: {
            appName: string;
            applicationId: string;
            buildServer: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
            environment: {
                environmentId: string;
                name: string;
                project: {
                    name: string;
                    projectId: string;
                };
            };
            icon: string | null;
            name: string;
            server: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
        } | null;
        applicationId: string | null;
        backupId: string | null;
        buildServer: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
        buildServerId: string | null;
        compose: {
            appName: string;
            composeId: string;
            environment: {
                environmentId: string;
                name: string;
                project: {
                    name: string;
                    projectId: string;
                };
            };
            icon: string | null;
            name: string;
            server: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
        } | null;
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
        server: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
        serverId: string | null;
        startedAt: string | null;
        status: "cancelled" | "done" | "error" | "running" | null;
        title: string;
        volumeBackupId: string | null;
    }[];
    total: number;
    counts: {
        total: number;
        running: number;
        done: number;
        error: number;
        cancelled: number;
    };
}>;
export declare const findHomeDeploymentsCentralized: (orgId: string, accessedServices: string[] | null) => Promise<{
    recent: {
        application: {
            appName: string;
            applicationId: string;
            buildServer: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
            environment: {
                environmentId: string;
                name: string;
                project: {
                    name: string;
                    projectId: string;
                };
            };
            icon: string | null;
            name: string;
            server: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
        } | null;
        applicationId: string | null;
        backupId: string | null;
        buildServer: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
        buildServerId: string | null;
        compose: {
            appName: string;
            composeId: string;
            environment: {
                environmentId: string;
                name: string;
                project: {
                    name: string;
                    projectId: string;
                };
            };
            icon: string | null;
            name: string;
            server: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
        } | null;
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
        server: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
        serverId: string | null;
        startedAt: string | null;
        status: "cancelled" | "done" | "error" | "running" | null;
        title: string;
        volumeBackupId: string | null;
    }[];
    failed: {
        application: {
            appName: string;
            applicationId: string;
            buildServer: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
            environment: {
                environmentId: string;
                name: string;
                project: {
                    name: string;
                    projectId: string;
                };
            };
            icon: string | null;
            name: string;
            server: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
        } | null;
        applicationId: string | null;
        backupId: string | null;
        buildServer: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
        buildServerId: string | null;
        compose: {
            appName: string;
            composeId: string;
            environment: {
                environmentId: string;
                name: string;
                project: {
                    name: string;
                    projectId: string;
                };
            };
            icon: string | null;
            name: string;
            server: {
                name: string;
                serverId: string;
                serverType: "build" | "deploy";
            } | null;
        } | null;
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
        server: {
            name: string;
            serverId: string;
            serverType: "build" | "deploy";
        } | null;
        serverId: string | null;
        startedAt: string | null;
        status: "cancelled" | "done" | "error" | "running" | null;
        title: string;
        volumeBackupId: string | null;
    }[];
}>;
export declare const updateDeployment: (deploymentId: string, deploymentData: Partial<Deployment>) => Promise<{
    deploymentId: string;
    title: string;
    description: string | null;
    status: "cancelled" | "done" | "error" | "running" | null;
    logPath: string;
    pid: string | null;
    applicationId: string | null;
    composeId: string | null;
    gameServerId: string | null;
    serverId: string | null;
    isPreviewDeployment: boolean | null;
    previewDeploymentId: string | null;
    createdAt: string;
    startedAt: string | null;
    finishedAt: string | null;
    errorMessage: string | null;
    scheduleId: string | null;
    backupId: string | null;
    rollbackId: string | null;
    volumeBackupId: string | null;
    buildServerId: string | null;
}[]>;
export declare const updateDeploymentStatus: (deploymentId: string, deploymentStatus: Deployment["status"]) => Promise<{
    deploymentId: string;
    title: string;
    description: string | null;
    status: "cancelled" | "done" | "error" | "running" | null;
    logPath: string;
    pid: string | null;
    applicationId: string | null;
    composeId: string | null;
    gameServerId: string | null;
    serverId: string | null;
    isPreviewDeployment: boolean | null;
    previewDeploymentId: string | null;
    createdAt: string;
    startedAt: string | null;
    finishedAt: string | null;
    errorMessage: string | null;
    scheduleId: string | null;
    backupId: string | null;
    rollbackId: string | null;
    volumeBackupId: string | null;
    buildServerId: string | null;
}[]>;
export declare const createServerDeployment: (deployment: Omit<z.infer<typeof apiCreateDeploymentServer>, "deploymentId" | "createdAt" | "status" | "logPath">) => Promise<{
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
export declare const removeLastFiveDeployments: (serverId: string) => Promise<void>;
export declare const removeDeploymentsByServerId: (server: Server) => Promise<void>;
export declare const findAllDeploymentsByServerId: (serverId: string) => Promise<{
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
}[]>;
export declare const clearOldDeployments: (appName: string, serverId: string | null) => Promise<void>;
