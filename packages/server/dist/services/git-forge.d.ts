import { gitForgeConnection } from "../db/schema/index.js";
import { type GitForgeProviderType } from "../utils/providers/index.js";
export type GitForgeConnection = typeof gitForgeConnection.$inferSelect;
export declare const isGitForgeProviderType: (value: string) => value is GitForgeProviderType;
type ForgeInput = {
    name: string;
    baseUrl?: string;
    internalUrl?: string;
    namespace?: string;
    region?: string;
    project?: string;
    location?: string;
    authMode?: string;
    username?: string;
    email?: string;
    accessToken?: string;
    refreshToken?: string;
    clientSecret?: string;
};
/**
 * Creates the provider row and its forge credentials in one transaction.
 *
 * The provider row is what applications reference, so it must never exist
 * without credentials: a half-created connection would show up as
 * "needs authorization" for no reason.
 */
export declare const createGitForgeConnection: (providerType: GitForgeProviderType, input: ForgeInput, organizationId: string, userId: string) => Promise<{
    gitProviderId: string;
    gitForgeConnectionId: string;
    providerType: "azuredevops" | "bitbucketdatacenter" | "codeberg" | "codecommit" | "forgejo" | "gerrit" | "securesourcemanager";
}>;
export declare const findGitForgeConnectionById: (gitForgeConnectionId: string) => Promise<{
    accessToken: string | null;
    authMode: string;
    baseUrl: string | null;
    clientSecret: string | null;
    email: string | null;
    expiresAt: number | null;
    gitForgeConnectionId: string;
    gitProvider: {
        createdAt: string;
        gitProviderId: string;
        name: string;
        organizationId: string;
        providerType: "azuredevops" | "bitbucket" | "bitbucketdatacenter" | "codeberg" | "codecommit" | "forgejo" | "gerrit" | "gitea" | "github" | "gitlab" | "securesourcemanager";
        sharedWithInstance: boolean;
        sharedWithOrganization: boolean;
        userId: string;
    };
    gitProviderId: string;
    internalUrl: string | null;
    lastAuthenticatedAt: number | null;
    location: string | null;
    namespace: string | null;
    project: string | null;
    refreshToken: string | null;
    region: string | null;
    username: string | null;
}>;
export declare const updateGitForgeConnection: (gitForgeConnectionId: string, input: Partial<Omit<GitForgeConnection, "gitForgeConnectionId" | "gitProviderId">>) => Promise<{
    gitForgeConnectionId: string;
    gitProviderId: string;
    baseUrl: string | null;
    internalUrl: string | null;
    namespace: string | null;
    region: string | null;
    project: string | null;
    location: string | null;
    authMode: string;
    username: string | null;
    email: string | null;
    accessToken: string | null;
    refreshToken: string | null;
    clientSecret: string | null;
    expiresAt: number | null;
    lastAuthenticatedAt: number | null;
}>;
export {};
