import { type apiCreateGitea, gitea } from "../db/schema/index.js";
import type { z } from "zod";
export type Gitea = typeof gitea.$inferSelect;
export declare const createGitea: (input: z.infer<typeof apiCreateGitea>, organizationId: string, userId: string) => Promise<{
    giteaId: string;
    clientId: string | null;
    giteaUrl: string;
}>;
export declare const findGiteaById: (giteaId: string) => Promise<{
    accessToken: string | null;
    clientId: string | null;
    clientSecret: string | null;
    expiresAt: number | null;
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
    giteaId: string;
    giteaInternalUrl: string | null;
    giteaUrl: string;
    lastAuthenticatedAt: number | null;
    redirectUri: string | null;
    refreshToken: string | null;
    scopes: string | null;
}>;
export declare const updateGitea: (giteaId: string, input: Partial<Gitea>) => Promise<{
    accessToken: string | null;
    clientId: string | null;
    clientSecret: string | null;
    expiresAt: number | null;
    gitProviderId: string;
    giteaId: string;
    giteaInternalUrl: string | null;
    giteaUrl: string;
    lastAuthenticatedAt: number | null;
    redirectUri: string | null;
    refreshToken: string | null;
    scopes: string | null;
}>;
