import type { apiBitbucketTestConnection, apiFindBitbucketBranches } from "../../db/schema/index.js";
import { type Bitbucket } from "../../services/bitbucket.js";
import type { InferResultType } from "../../types/with.js";
import type { z } from "zod";
import { type GitProviderAdapter } from "./types.js";
export type ApplicationWithBitbucket = InferResultType<"applications", {
    bitbucket: true;
}>;
export type ComposeWithBitbucket = InferResultType<"compose", {
    bitbucket: true;
}>;
export declare const getBitbucketCloneUrl: (bitbucketProvider: {
    apiToken?: string | null;
    bitbucketUsername?: string | null;
    appPassword?: string | null;
    bitbucketEmail?: string | null;
    bitbucketWorkspaceName?: string | null;
} | null, repoClone: string) => string;
export declare const getBitbucketHeaders: (bitbucketProvider: Bitbucket) => {
    Authorization: string;
};
interface CloneBitbucketRepository {
    appName: string;
    bitbucketRepository: string | null;
    bitbucketRepositorySlug?: string | null;
    bitbucketOwner: string | null;
    bitbucketBranch: string | null;
    bitbucketId: string | null;
    enableSubmodules: boolean;
    serverId: string | null;
    type?: "application" | "compose";
    outputPathOverride?: string;
}
export declare const cloneBitbucketRepository: ({ type, ...entity }: CloneBitbucketRepository) => Promise<string>;
export declare const getBitbucketRepositories: (bitbucketId?: string) => Promise<{
    name: string;
    url: string;
    slug: string;
    owner: {
        username: string;
    };
}[]>;
export declare const getBitbucketBranches: (input: z.infer<typeof apiFindBitbucketBranches>) => Promise<{
    name: string;
    commit: {
        sha: string;
    };
}[]>;
export declare const testBitbucketConnection: (input: z.infer<typeof apiBitbucketTestConnection>) => Promise<0>;
/**
 * Bitbucket Cloud implementation of the normalized provider contract.
 *
 * Bitbucket has no application-install model, so the connection is a static
 * Atlassian API token (or an app password) plus the workspace to act in. That
 * has two consequences the rest of Aether Mailer has to know about: the identity is
 * the Atlassian account, and repositories are always scoped to a workspace —
 * which is why `organizations` and `webhooks` are reported as unsupported.
 */
export declare const bitbucketGitProviderAdapter: GitProviderAdapter<Bitbucket>;
export {};
