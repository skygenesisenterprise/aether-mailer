export declare const getContainers: (serverId?: string | null) => Promise<{
    containerId: string;
    name: string;
    image: string;
    imageId: string;
    ports: {
        ip: string;
        privatePort: number;
        publicPort: number;
        type: string;
    }[];
    state: string;
    status: string;
    health: string | null;
    createdAt: number;
    serverId: string | null;
    labels: {
        [label: string]: string;
    };
    command: string;
}[]>;
export declare const getConfig: (containerId: string, serverId?: string | null) => Promise<any>;
export declare const getContainersByAppNameMatch: (appName: string, appType?: "stack" | "docker-compose", serverId?: string) => Promise<{
    containerId: string;
    name: string;
    state: string;
    status: string;
}[]>;
export declare const getStackContainersByAppName: (appName: string, serverId?: string) => Promise<{
    containerId: string;
    name: string;
    state: string;
    node: string;
    currentState: string;
    error: string;
}[]>;
export declare const getServiceContainersByAppName: (appName: string, serverId?: string) => Promise<{
    containerId: string;
    name: string;
    state: string;
    currentState: string;
    node: string;
    error: string;
}[]>;
export declare const getContainersByAppLabel: (appName: string, type: "standalone" | "swarm", serverId?: string) => Promise<{
    containerId: string;
    name: string;
    state: string;
}[] | undefined>;
export declare const getContainerLogs: (appNameOrId: string, tail?: number, since?: string, search?: string, serverId?: string | null, useContainerIdDirectly?: boolean) => Promise<string>;
export declare const containerRestart: (containerId: string, serverId?: string) => Promise<void>;
export declare const containerStart: (containerId: string, serverId?: string) => Promise<void>;
export declare const containerStop: (containerId: string, serverId?: string) => Promise<void>;
export declare const containerKill: (containerId: string, serverId?: string) => Promise<void>;
export declare const containerRemove: (containerId: string, serverId?: string) => Promise<void>;
export declare const getSwarmNodes: (serverId?: string) => Promise<any[] | undefined>;
export declare const getNodeInfo: (nodeId: string, serverId?: string) => Promise<any>;
export declare const getNodeApplications: (serverId?: string) => Promise<any[] | undefined>;
export declare const getApplicationInfo: (appNames: string[], serverId?: string) => Promise<any[] | undefined>;
export declare const getAllContainerStats: (serverId?: string) => Promise<any[]>;
export declare const uploadFileToContainer: (containerId: string, fileBuffer: Buffer, fileName: string, destinationPath: string, serverId?: string | null) => Promise<void>;
export declare const CONTAINER_FILE_SIZE_LIMIT: number;
export declare const listContainerFiles: (containerId: string, path: string, serverId?: string) => Promise<{
    name: string;
    isDirectory: boolean;
}[]>;
export declare const readContainerFile: (containerId: string, filePath: string, serverId?: string) => Promise<{
    content: string;
    truncated: boolean;
}>;
export declare const writeContainerFile: (containerId: string, filePath: string, content: string, serverId?: string) => Promise<void>;
export declare const deleteContainerFile: (containerId: string, path: string, serverId?: string) => Promise<void>;
export interface DockerEvent {
    Type?: string;
    Action?: string;
    Actor?: {
        ID?: string;
        Attributes?: Record<string, string>;
    };
    time?: number;
}
export declare const getDockerEvents: (serverId?: string | null, minutes?: number) => Promise<{
    events: DockerEvent[];
    fetchedAt: string;
}>;
