import type { OverviewBackup, OverviewDomain, OverviewService } from "./overview-shared.js";
export * from "./overview-shared.js";
export declare const getAllServicesForOrganization: (orgId: string, accessedServices: string[] | null) => Promise<OverviewService[]>;
export declare const getAllBackupsForOrganization: (orgId: string, accessedServices: string[] | null, permissions: {
    backup: boolean;
    volumeBackup: boolean;
}) => Promise<OverviewBackup[]>;
export declare const getAllDomainsForOrganization: (orgId: string, accessedServices: string[] | null) => Promise<OverviewDomain[]>;
