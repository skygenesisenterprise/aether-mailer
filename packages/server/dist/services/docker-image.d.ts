export interface DockerImage {
    Repository: string;
    Tag: string;
    ID: string;
    Digest?: string;
    CreatedAt: string;
    CreatedSince: string;
    Size: string;
    SharedSize?: string;
    UniqueSize?: string;
    VirtualSize?: string;
}
export declare const getImages: (serverId?: string) => Promise<DockerImage[]>;
export declare const getImageConfig: (imageRef: string, serverId?: string) => Promise<any>;
interface RemoveImageParams {
    repository: string;
    tag: string;
    id: string;
    force?: boolean;
}
export declare const removeImage: ({ repository, tag, id, force }: RemoveImageParams, serverId?: string) => Promise<void>;
export {};
