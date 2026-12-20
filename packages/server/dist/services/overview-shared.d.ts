export type OverviewServiceType = "application" | "postgres" | "mysql" | "mariadb" | "mongo" | "redis" | "compose" | "libsql" | "game-server";
export interface OverviewService {
    id: string;
    type: OverviewServiceType;
    name: string;
    appName: string;
    status: string | null;
    createdAt: string;
    serverId: string | null;
    serverName: string | null;
    icon: string | null;
    configuredReplicas?: number | null;
    projectId: string;
    projectName: string;
    environmentId: string;
    environmentName: string;
    lastDeployAt: string | null;
}
export type OverviewSortBy = "name-asc" | "name-desc" | "type-asc" | "type-desc" | "createdAt-asc" | "createdAt-desc" | "lastDeploy-asc" | "lastDeploy-desc";
export declare const sortOverviewServices: (services: OverviewService[], sortBy: OverviewSortBy) => OverviewService[];
export declare const DB_ENGINE_ICON_TYPES: Set<string>;
export declare const getServiceOverviewIcon: (service: {
    type: OverviewServiceType;
    icon: string | null;
}) => {
    kind: "db";
    engine: string;
} | {
    kind: "custom";
    url: string;
} | {
    kind: "generic";
    type: "application" | "compose" | "game-server";
};
export type OverviewBackupKind = "backup" | "volumeBackup";
export interface OverviewBackup {
    deploymentId: string;
    kind: OverviewBackupKind;
    status: string | null;
    createdAt: string;
    destinationId: string;
    destinationName: string;
    databaseType: string | null;
    serviceType: string | null;
    backupType: "database" | "compose" | null;
    serviceName: string;
    serviceOwnerId: string | null;
    serviceOwnerType: OverviewServiceType | "web-server";
    serverId: string | null;
    projectId: string | null;
    environmentId: string | null;
}
export type OverviewDomainOwnerType = "application" | "compose";
export interface OverviewDomain {
    domainId: string;
    host: string;
    path: string | null;
    port: number | null;
    customEntrypoint: string | null;
    https: boolean;
    certificateType: "letsencrypt" | "none" | "custom";
    createdAt: string;
    enabled: boolean;
    domainType: "application" | "compose" | "preview" | null;
    serviceOwnerId: string;
    serviceOwnerType: OverviewDomainOwnerType;
    serviceName: string;
    projectId: string;
    projectName: string;
    environmentId: string;
    environmentName: string;
}
export type OverviewDomainSortBy = "createdAt-asc" | "createdAt-desc" | "port-asc" | "port-desc";
export declare const sortOverviewDomains: (domains: OverviewDomain[], sortBy: OverviewDomainSortBy) => OverviewDomain[];
export declare const getBackupOverviewIcon: (row: Pick<OverviewBackup, "databaseType" | "serviceType" | "serviceOwnerType">) => {
    kind: "db";
    engine: string;
} | {
    kind: "generic";
    type: "application" | "compose" | "game-server";
} | {
    kind: "webServer";
};
