interface PatchRepoConfig {
    type: "application" | "compose";
    id: string;
}
/**
 * Ensure patch repo exists and is up-to-date
 * Returns path to the repo
 */
export declare const ensurePatchRepo: ({ type, id, }: PatchRepoConfig) => Promise<string>;
interface DirectoryEntry {
    name: string;
    path: string;
    type: "file" | "directory";
    children?: DirectoryEntry[];
}
/**
 * Read directory tree of the patch repo
 */
export declare const readPatchRepoDirectory: (repoPath: string, serverId?: string | null) => Promise<DirectoryEntry[]>;
export declare const readPatchRepoFile: (id: string, type: "application" | "compose", filePath: string) => Promise<string>;
/**
 * Clean all patch repos
 */
export declare const cleanPatchRepos: (serverId?: string | null) => Promise<void>;
export {};
