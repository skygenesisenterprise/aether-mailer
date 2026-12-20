import { type apiCreateBitbucket, type apiUpdateBitbucket, bitbucket } from "../db/schema/index.js";
import type { z } from "zod";
export type Bitbucket = typeof bitbucket.$inferSelect;
export declare const createBitbucket: (input: z.infer<typeof apiCreateBitbucket>, organizationId: string, userId: string) => Promise<void>;
export declare const findBitbucketById: (bitbucketId: string) => Promise<{
    apiToken: string | null;
    appPassword: string | null;
    bitbucketEmail: string | null;
    bitbucketId: string;
    bitbucketUsername: string | null;
    bitbucketWorkspaceName: string | null;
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
}>;
export declare const updateBitbucket: (bitbucketId: string, input: z.infer<typeof apiUpdateBitbucket>) => Promise<{
    bitbucketId: string;
    bitbucketUsername: string | null;
    bitbucketEmail: string | null;
    appPassword: string | null;
    apiToken: string | null;
    bitbucketWorkspaceName: string | null;
    gitProviderId: string;
} | undefined>;
