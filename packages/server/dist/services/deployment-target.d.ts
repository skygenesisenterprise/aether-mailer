type Session = {
    userId: string;
    activeOrganizationId: string;
};
export type ValidatedDeploymentTarget = {
    serverId: string;
    name: string;
    serverType: "deploy" | "build";
    serverStatus: "active" | "inactive";
    sshKeyId: string | null;
};
/**
 * Authoritative deployment-target resolution.
 *
 * - `null` means explicit local execution on the Control Plane (allowed only
 *   when the caller opts into it).
 * - A string serverId is validated against organization ownership, the caller's
 *   accessible servers, active status, `deploy` role and SSH-key presence.
 * - Never trusts client input: organization + access checks happen here.
 * - Never returns secrets: only non-sensitive identity fields are exposed.
 */
export declare const validateDeploymentTarget: ({ serverId, session, allowLocal, }: {
    serverId?: string | null;
    session: Session;
    allowLocal?: boolean;
}) => Promise<ValidatedDeploymentTarget | null>;
/**
 * Validates a build server reference (must be `build` role, active, connected).
 * Returns null when no build server is configured, which is the default.
 */
export declare const validateBuildServer: ({ buildServerId, session, }: {
    buildServerId?: string | null;
    session: Session;
}) => Promise<{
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
} | null>;
export {};
