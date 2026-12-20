import { type apiCreateGithub, github } from "../db/schema/index.js";
import type { z } from "zod";
export type Github = typeof github.$inferSelect;
export declare const createGithub: (input: z.infer<typeof apiCreateGithub>, organizationId: string, userId: string) => Promise<{
    gitProviderId: string;
    githubAppId: number | null;
    githubAppMode: string;
    githubAppName: string | null;
    githubClientId: string | null;
    githubClientSecret: string | null;
    githubConnectionRequestExpiresAt: number | null;
    githubConnectionRequestId: string | null;
    githubId: string;
    githubInstallationId: string | null;
    githubInstallationSuspendedAt: string | null;
    githubOfficialAccountLogin: string | null;
    githubOfficialAccountName: string | null;
    githubOfficialAccountType: string | null;
    githubPrivateKey: string | null;
    githubReauthorizationRequiredAt: string | null;
    githubUrl: string;
    githubUserAccessToken: string | null;
    githubUserLogin: string | null;
    githubUserRefreshToken: string | null;
    githubUserTokenExpiresAt: string | null;
    githubWebhookSecret: string | null;
} | undefined>;
export declare const findGithubById: (githubId: string) => Promise<{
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
    githubAppId: number | null;
    githubAppMode: string;
    githubAppName: string | null;
    githubClientId: string | null;
    githubClientSecret: string | null;
    githubConnectionRequestExpiresAt: number | null;
    githubConnectionRequestId: string | null;
    githubId: string;
    githubInstallationId: string | null;
    githubInstallationSuspendedAt: string | null;
    githubOfficialAccountLogin: string | null;
    githubOfficialAccountName: string | null;
    githubOfficialAccountType: string | null;
    githubPrivateKey: string | null;
    githubReauthorizationRequiredAt: string | null;
    githubUrl: string;
    githubUserAccessToken: string | null;
    githubUserLogin: string | null;
    githubUserRefreshToken: string | null;
    githubUserTokenExpiresAt: string | null;
    githubWebhookSecret: string | null;
}>;
/**
 * Which column identified a GitHub connection.
 *
 * `githubId` and `gitProviderId` are different identifiers of different rows:
 * the first names the `github` credential row, the second the normalized
 * `git_provider` connection. They are never interchangeable, so the lookup
 * reports the column that matched instead of guessing.
 */
/** A GitHub credential row together with the connection it belongs to. */
export type GithubWithProvider = Awaited<ReturnType<typeof findGithubById>>;
export type GithubConnectionResolution = {
    github: GithubWithProvider;
    matchedBy: "githubId" | "gitProviderId";
};
/**
 * Resolves a GitHub connection from either identifier the dashboard holds.
 *
 * Project Services works with the normalized `gitProviderId` (`gitProvider.getAll`
 * and every source selector return it), while the GitHub settings dialog and
 * services created before the unified layer store the `githubId`. Looking one up
 * as the other is what made the Project Services repository selector fail, and
 * the failure surfaced as an HTTP 400/404 instead of a usable list.
 *
 * The `githubId` is tried first so an existing caller keeps its exact behaviour;
 * only when no GitHub row has that primary key is the value read as a
 * `gitProviderId`.
 */
export declare const resolveGithubConnection: (identifier: string) => Promise<GithubConnectionResolution>;
export declare const updateGithub: (githubId: string, input: Partial<Github>) => Promise<{
    githubId: string;
    githubAppName: string | null;
    githubAppId: number | null;
    githubClientId: string | null;
    githubClientSecret: string | null;
    githubInstallationId: string | null;
    githubPrivateKey: string | null;
    githubWebhookSecret: string | null;
    githubInstallationSuspendedAt: string | null;
    githubUrl: string;
    githubAppMode: string;
    githubOfficialAccountLogin: string | null;
    githubOfficialAccountType: string | null;
    githubOfficialAccountName: string | null;
    githubConnectionRequestId: string | null;
    githubConnectionRequestExpiresAt: number | null;
    githubUserAccessToken: string | null;
    githubUserRefreshToken: string | null;
    githubUserTokenExpiresAt: string | null;
    githubUserLogin: string | null;
    githubReauthorizationRequiredAt: string | null;
    gitProviderId: string;
} | undefined>;
export declare const getIssueComment: (appName: string, status: "success" | "error" | "running" | "initializing", previewDomain: string) => string;
interface CommentExists {
    owner: string;
    repository: string;
    comment_id: number;
    githubId: string;
}
export declare const issueCommentExists: ({ owner, repository, comment_id, githubId, }: CommentExists) => Promise<boolean>;
interface Comment {
    owner: string;
    repository: string;
    issue_number: string;
    body: string;
    comment_id: number;
    githubId: string;
}
export declare const updateIssueComment: ({ owner, repository, issue_number, body, comment_id, githubId, }: Comment) => Promise<void>;
interface CommentCreate {
    appName: string;
    owner: string;
    repository: string;
    issue_number: string;
    previewDomain: string;
    githubId: string;
    previewDeploymentId: string;
}
export declare const createPreviewDeploymentComment: ({ owner, repository, issue_number, previewDomain, appName, githubId, previewDeploymentId, }: CommentCreate) => Promise<{
    previewDeploymentId: string;
    branch: string;
    pullRequestId: string;
    pullRequestNumber: string;
    pullRequestURL: string;
    pullRequestTitle: string;
    pullRequestCommentId: string;
    previewStatus: "done" | "error" | "idle" | "running";
    appName: string;
    applicationId: string;
    domainId: string | null;
    createdAt: string;
    expiresAt: string | null;
} | undefined>;
/**
 * Generate security notification message for blocked PR deployments
 */
export declare const getSecurityBlockedMessage: (prAuthor: string, repositoryName: string, permission: string | null) => string;
/**
 * Check if a security notification comment already exists on a GitHub PR
 * This prevents creating duplicate security comments on subsequent pushes
 */
export declare const hasExistingSecurityComment: ({ owner, repository, prNumber, githubId, }: {
    owner: string;
    repository: string;
    prNumber: number;
    githubId: string;
}) => Promise<boolean>;
/**
 * Create a security notification comment on a GitHub PR
 */
export declare const createSecurityBlockedComment: ({ owner, repository, prNumber, prAuthor, permission, githubId, }: {
    owner: string;
    repository: string;
    prNumber: number;
    prAuthor: string;
    permission: string | null;
    githubId: string;
}) => Promise<{
    id: number;
    node_id: string;
    url: string;
    body?: string;
    body_text?: string;
    body_html?: string;
    html_url: string;
    user: {
        name?: string | null;
        email?: string | null;
        login: string;
        id: number;
        node_id: string;
        avatar_url: string;
        gravatar_id: string | null;
        url: string;
        html_url: string;
        followers_url: string;
        following_url: string;
        gists_url: string;
        starred_url: string;
        subscriptions_url: string;
        organizations_url: string;
        repos_url: string;
        events_url: string;
        received_events_url: string;
        type: string;
        site_admin: boolean;
        starred_at?: string;
    } | null;
    created_at: string;
    updated_at: string;
    issue_url: string;
    author_association: "COLLABORATOR" | "CONTRIBUTOR" | "FIRST_TIMER" | "FIRST_TIME_CONTRIBUTOR" | "MANNEQUIN" | "MEMBER" | "NONE" | "OWNER";
    performed_via_github_app?: {
        id: number;
        slug?: string;
        node_id: string;
        owner: {
            name?: string | null;
            email?: string | null;
            login: string;
            id: number;
            node_id: string;
            avatar_url: string;
            gravatar_id: string | null;
            url: string;
            html_url: string;
            followers_url: string;
            following_url: string;
            gists_url: string;
            starred_url: string;
            subscriptions_url: string;
            organizations_url: string;
            repos_url: string;
            events_url: string;
            received_events_url: string;
            type: string;
            site_admin: boolean;
            starred_at?: string;
        } | null;
        name: string;
        description: string | null;
        external_url: string;
        html_url: string;
        created_at: string;
        updated_at: string;
        permissions: {
            issues?: string;
            checks?: string;
            metadata?: string;
            contents?: string;
            deployments?: string;
            [key: string]: string | undefined;
        };
        events: string[];
        installations_count?: number;
        client_id?: string;
        client_secret?: string;
        webhook_secret?: string | null;
        pem?: string;
    } | null;
    reactions?: {
        url: string;
        total_count: number;
        "+1": number;
        "-1": number;
        laugh: number;
        confused: number;
        heart: number;
        hooray: number;
        eyes: number;
        rocket: number;
    };
} | null>;
export {};
