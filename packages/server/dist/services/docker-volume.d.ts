export interface DockerVolume {
    Name: string;
    Driver: string;
    Scope: string;
    Mountpoint: string;
    Labels: string;
    Availability?: string;
    Group?: string;
    Links?: string;
    Size?: string;
    Status?: string;
}
export declare const getVolumes: (serverId?: string) => Promise<DockerVolume[]>;
export declare const getVolumesSize: (serverId?: string) => Promise<{
    name: string;
    size: string | null;
}[]>;
export declare const getVolumeConfig: (volumeName: string, serverId?: string) => Promise<any>;
export declare const removeVolume: (volumeName: string, serverId?: string) => Promise<void>;
export declare const listVolumeFiles: (volumeName: string, path: string, serverId?: string) => Promise<{
    name: string;
    isDirectory: boolean;
}[]>;
export declare const readVolumeFile: (volumeName: string, filePath: string, serverId?: string) => Promise<{
    content: string;
    truncated: boolean;
}>;
export declare const writeVolumeFile: (volumeName: string, filePath: string, content: string, serverId?: string) => Promise<void>;
export declare const deleteVolumeFile: (volumeName: string, path: string, serverId?: string) => Promise<void>;
