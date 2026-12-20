import { gitProvider } from "../db/schema/index.js";
import { type GitProviderAdapter, type GitProviderHealth, type GitProviderIdentity, type GitProviderListOptions, type GitProviderRepositoryRef, type GitProviderType } from "../utils/providers/index.js";
export type GitProvider = typeof gitProvider.$inferSelect;
export declare const removeGitProvider: (gitProviderId: string) => Promise<{
    createdAt: string;
    gitProviderId: string;
    name: string;
    organizationId: string;
    providerType: "azuredevops" | "bitbucket" | "bitbucketdatacenter" | "codeberg" | "codecommit" | "forgejo" | "gerrit" | "gitea" | "github" | "gitlab" | "securesourcemanager";
    sharedWithInstance: boolean;
    sharedWithOrganization: boolean;
    userId: string;
} | undefined>;
export declare const findGitProviderById: (gitProviderId: string) => Promise<{
    createdAt: string;
    gitProviderId: string;
    name: string;
    organizationId: string;
    providerType: "azuredevops" | "bitbucket" | "bitbucketdatacenter" | "codeberg" | "codecommit" | "forgejo" | "gerrit" | "gitea" | "github" | "gitlab" | "securesourcemanager";
    sharedWithInstance: boolean;
    sharedWithOrganization: boolean;
    userId: string;
}>;
export declare const updateGitProvider: (gitProviderId: string, input: Partial<GitProvider>) => Promise<{
    gitProviderId: string;
    name: string;
    providerType: "azuredevops" | "bitbucket" | "bitbucketdatacenter" | "codeberg" | "codecommit" | "forgejo" | "gerrit" | "gitea" | "github" | "gitlab" | "securesourcemanager";
    createdAt: string;
    organizationId: string;
    userId: string;
    sharedWithOrganization: boolean;
    sharedWithInstance: boolean;
} | undefined>;
export declare const canEditDeployGitSource: (gitProviderId: string, session: {
    userId: string;
    activeOrganizationId: string;
}) => Promise<boolean>;
export declare const getAccessibleGitProviderIds: (session: {
    userId: string;
    activeOrganizationId: string;
}) => Promise<Set<string>>;
/**
 * Authorizes read access to a specific git provider for the current session.
 * Throws if the provider belongs to a different organization (cross-org IDOR)
 * or if the caller is not entitled to it within the active organization.
 *
 * This only proves the caller may *use* the provider (e.g. pick it as a repo
 * source when creating a deploy) - it does NOT mean they may see its raw
 * credentials. Being able to use a shared provider and being able to read its
 * OAuth tokens / client secrets / private keys are different privileges; gate
 * the latter with canViewGitProviderSecrets before returning secret fields.
 */
export declare const assertGitProviderAccess: (session: {
    userId: string;
    activeOrganizationId: string;
}, provider: {
    gitProviderId: string;
    organizationId: string;
}) => Promise<void>;
export declare const canViewGitProviderSecrets: (session: {
    userId: string;
    activeOrganizationId: string;
}, provider: {
    userId: string;
    organizationId: string;
}) => Promise<boolean>;
/**
 * Normalized access to a connected Git provider.
 *
 * Everything above this layer (the settings page, the application repository
 * selector, the deployment pipeline) uses these functions instead of talking to
 * GitHub/GitLab/Bitbucket/Gitea directly, which is what keeps provider specifics
 * out of the Project / Application / Deployment model.
 */
/**
 * A provider row together with its own credential table.
 *
 * The credential tables are one-to-one children of `git_provider`, so exactly
 * one of them is set; `config` is that child's row, and `type` carries the
 * `providerType` so a single loader can hand the right adapter the right shape.
 */
export type ConnectedGitProvider = {
    gitProvider: GitProvider;
    type: GitProviderType;
    config: Record<string, unknown>;
};
/**
 * Loads a provider with its credentials.
 *
 * Throws when the provider type has no credential row, which can only happen if
 * a provider was created without going through its own setup flow.
 */
export declare const loadConnectedGitProvider: (gitProviderId: string) => Promise<ConnectedGitProvider>;
/** Adapter bound to a stored connection. */
export declare const getGitProviderAdapterFor: <C = unknown>(connected: ConnectedGitProvider) => GitProviderAdapter<C>;
/**
 * Reports whether a connection is usable for repository based deployments.
 *
 * `connected` is deliberately stricter than "the API answered 200": the probe
 * lists repositories through the adapter, so a connection that authenticates but
 * cannot see any repository (a GitHub App installed on the wrong account, a
 * revoked token) is reported with the status that matches the fix.
 */
export declare const getGitProviderHealth: (gitProviderId: string) => Promise<GitProviderHealth>;
/** Repositories the connection can deploy from. */
export declare const listGitProviderRepositories: (gitProviderId: string, options?: GitProviderListOptions) => Promise<import("../utils/providers/index.js").GitProviderRepository[]>;
/** Server-side repository search, when the provider supports it. */
export declare const searchGitProviderRepositories: (gitProviderId: string, query: string, options?: GitProviderListOptions) => Promise<import("../utils/providers/index.js").GitProviderRepository[]>;
/** Branches of a repository, in the normalized shape. */
export declare const listGitProviderBranches: (gitProviderId: string, repository: GitProviderRepositoryRef) => Promise<import("../utils/providers/index.js").GitProviderBranch[]>;
/**
 * Tags of a repository, in the normalized shape.
 *
 * A provider that cannot list tags reports an empty list instead of an error:
 * the ref selector then shows branches only, which is the behaviour that
 * existed before tags were part of the contract.
 */
export declare const listGitProviderTags: (gitProviderId: string, repository: GitProviderRepositoryRef) => Promise<import("../utils/providers/index.js").GitProviderTag[]>;
/** Identity the connection acts as. */
export declare const getGitProviderIdentity: (gitProviderId: string) => Promise<GitProviderIdentity>;
/**
 * Resolves a ref (branch, tag or short sha) to a commit.
 *
 * Returns `null` when the provider cannot answer or does not know the ref, so a
 * caller can decide between "not found" and "not supported".
 */
export declare const getGitProviderCommit: (gitProviderId: string, repository: GitProviderRepositoryRef, ref: string) => Promise<import("../utils/providers/index.js").GitProviderCommit | null>;
/** Whether the connection may read / write a repository. */
export declare const getGitProviderRepositoryPermissions: (gitProviderId: string, repository: GitProviderRepositoryRef) => Promise<{
    pull: boolean;
    push: boolean;
} | null>;
