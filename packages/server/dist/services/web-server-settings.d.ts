import { webServerSettings } from "../db/schema/index.js";
/**
 * Get the web server settings (singleton - only one row should exist)
 */
export declare const getWebServerSettings: () => Promise<{
    buildsConcurrency: number;
    certificateType: "custom" | "letsencrypt" | "none";
    cleanupCacheApplications: boolean;
    cleanupCacheOnCompose: boolean;
    cleanupCacheOnPreviews: boolean;
    createdAt: Date | null;
    customCertResolver: string | null;
    enableDockerCleanup: boolean;
    enforceSSO: boolean;
    host: string | null;
    https: boolean;
    id: string;
    letsEncryptEmail: string | null;
    logCleanupCron: string | null;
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
    remoteServersOnly: boolean;
    serverIp: string | null;
    sshPrivateKey: string | null;
    tlsPlan: import("../index.js").TlsPlan | null;
    updatedAt: Date;
    whitelabelingConfig: {
        appName: string | null;
        appDescription: string | null;
        logoUrl: string | null;
        faviconUrl: string | null;
        customCss: string | null;
        loginLogoUrl: string | null;
        supportUrl: string | null;
        docsUrl: string | null;
        errorPageTitle: string | null;
        errorPageDescription: string | null;
        footerText: string | null;
        ogImageUrl: string | null;
    } | null;
} | undefined>;
/**
 * Update web server settings
 */
export declare const updateWebServerSettings: (updates: Partial<typeof webServerSettings.$inferInsert>) => Promise<{
    id: string;
    serverIp: string | null;
    certificateType: "custom" | "letsencrypt" | "none";
    tlsPlan: import("../index.js").TlsPlan | null;
    https: boolean;
    host: string | null;
    customCertResolver: string | null;
    letsEncryptEmail: string | null;
    sshPrivateKey: string | null;
    enableDockerCleanup: boolean;
    logCleanupCron: string | null;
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
    whitelabelingConfig: {
        appName: string | null;
        appDescription: string | null;
        logoUrl: string | null;
        faviconUrl: string | null;
        customCss: string | null;
        loginLogoUrl: string | null;
        supportUrl: string | null;
        docsUrl: string | null;
        errorPageTitle: string | null;
        errorPageDescription: string | null;
        footerText: string | null;
        ogImageUrl: string | null;
    } | null;
    remoteServersOnly: boolean;
    buildsConcurrency: number;
    enforceSSO: boolean;
    cleanupCacheApplications: boolean;
    cleanupCacheOnPreviews: boolean;
    cleanupCacheOnCompose: boolean;
    createdAt: Date | null;
    updatedAt: Date;
} | undefined>;
type Settings = typeof webServerSettings.$inferSelect;
type DashboardInput = Pick<Settings, "host"> & Partial<Pick<Settings, "https" | "certificateType" | "customCertResolver" | "letsEncryptEmail">>;
export declare function recoverDashboardAssignment(): Promise<void>;
export declare function assignDashboardDomain(input: DashboardInput, organizationId: string): Promise<{
    id: string;
    serverIp: string | null;
    certificateType: "custom" | "letsencrypt" | "none";
    tlsPlan: import("../index.js").TlsPlan | null;
    https: boolean;
    host: string | null;
    customCertResolver: string | null;
    letsEncryptEmail: string | null;
    sshPrivateKey: string | null;
    enableDockerCleanup: boolean;
    logCleanupCron: string | null;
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
    whitelabelingConfig: {
        appName: string | null;
        appDescription: string | null;
        logoUrl: string | null;
        faviconUrl: string | null;
        customCss: string | null;
        loginLogoUrl: string | null;
        supportUrl: string | null;
        docsUrl: string | null;
        errorPageTitle: string | null;
        errorPageDescription: string | null;
        footerText: string | null;
        ogImageUrl: string | null;
    } | null;
    remoteServersOnly: boolean;
    buildsConcurrency: number;
    enforceSSO: boolean;
    cleanupCacheApplications: boolean;
    cleanupCacheOnPreviews: boolean;
    cleanupCacheOnCompose: boolean;
    createdAt: Date | null;
    updatedAt: Date;
}>;
export {};
