import { type Gitea } from "../../services/gitea.js";
import type { InferResultType } from "../../types/with.js";
import { type GitProviderAdapter } from "./types.js";
export declare const getErrorCloneRequirements: (entity: {
    giteaRepository?: string | null;
    giteaOwner?: string | null;
    giteaBranch?: string | null;
}) => string[];
export declare const refreshGiteaToken: (giteaProviderId: string) => Promise<any>;
export type ApplicationWithGitea = InferResultType<"applications", {
    gitea: true;
}>;
export type ComposeWithGitea = InferResultType<"compose", {
    gitea: true;
}>;
interface CloneGiteaRepository {
    appName: string;
    giteaBranch: string | null;
    giteaId: string | null;
    giteaOwner: string | null;
    giteaRepository: string | null;
    enableSubmodules: boolean;
    serverId: string | null;
    type?: "application" | "compose";
    outputPathOverride?: string;
}
export declare const cloneGiteaRepository: ({ type, ...entity }: CloneGiteaRepository) => Promise<string>;
export declare const haveGiteaRequirements: (giteaProvider: Gitea) => boolean;
export declare const testGiteaConnection: (input: {
    giteaId: string;
}) => Promise<number>;
export declare const getGiteaRepositories: (giteaId?: string) => Promise<{
    id: any;
    name: any;
    url: any;
    owner: {
        username: any;
    };
}[]>;
export declare const getGiteaBranches: (input: {
    giteaId?: string;
    owner: string;
    repo: string;
}) => Promise<{
    id: string;
    name: string;
    commit: {
        id: string;
    };
}[]>;
/**
 * Gitea implementation of the normalized provider contract.
 *
 * Gitea is usually self-hosted, so every call goes through the configured URL
 * and may be routed to the internal one. Organization repositories are included
 * (`/user/repos` returns both), which is why the adapter declares that
 * capability while still exposing the token's own identity.
 */
export declare const giteaGitProviderAdapter: GitProviderAdapter<Gitea>;
export {};
