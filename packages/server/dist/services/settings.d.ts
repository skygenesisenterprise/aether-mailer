import { type TraefikOptions } from "../setup/traefik-setup.js";
export { checkReleaseAssets, computeUpdateStatus, DEFAULT_UPDATE_DATA, getAetherMailerImageTag, getUpdateData, getUpdateStatus, type IUpdateData, type IUpdateStatusData, invalidateUpdateCache, isUpdateInstallable, AETHER_MAILER_GITHUB_REPOSITORY, AETHER_MAILER_IMAGE, normalizeVersion, REQUIRED_RELEASE_ASSETS, toReleaseTag, UPDATE_INSTALLABLE_STATUS, UPDATE_PENDING_STATUSES, type UpdateStatus, updateAetherMailerServices, } from "./update.js";
interface TreeDataItem {
    id: string;
    name: string;
    type: "file" | "directory";
    children?: TreeDataItem[];
}
export declare const readDirectory: (dirPath: string, serverId?: string) => Promise<TreeDataItem[]>;
export declare const getDockerResourceType: (resourceName: string, serverId?: string) => Promise<"service" | "standalone" | "unknown">;
export declare const reloadDockerResource: (resourceName: string, serverId?: string, version?: string) => Promise<void>;
export declare const readEnvironmentVariables: (resourceName: string, serverId?: string) => Promise<any>;
export declare const readPorts: (resourceName: string, serverId?: string) => Promise<{
    targetPort: number;
    publishedPort: number;
    protocol?: string;
}[]>;
export declare const checkPortInUse: (port: number, serverId?: string) => Promise<{
    isInUse: boolean;
    conflictingContainer?: string;
}>;
export declare const writeTraefikSetup: (input: TraefikOptions) => Promise<void>;
export declare const reconnectServicesToTraefik: (serverId?: string) => Promise<void>;
