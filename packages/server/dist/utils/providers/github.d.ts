import type { apiFindGithubBranches } from "../../db/schema/index.js";
import { type Github } from "../../services/github.js";
import type { InferResultType } from "../../types/with.js";
import { Octokit } from "octokit";
import type { z } from "zod";
import { type GitProviderAdapter } from "./types.js";
export declare const DEFAULT_GITHUB_URL = "https://github.com";
export declare const DEFAULT_GITHUB_API_URL = "https://api.github.com";
export declare const parseGithubBaseUrl: (githubUrl?: string | null) => {
    url: string;
} | {
    error: string;
};
export declare const normalizeGithubUrl: (githubUrl?: string | null) => string;
export declare const deriveGithubApiUrl: (githubUrl?: string | null) => string;
/**
 * True for a connection of the official public Aether Mailer App.
 *
 * Such a connection holds a GitHub *user* access token obtained with the
 * device flow. It never holds the App private key or client secret, and it
 * does not mint installation tokens: the user token is the credential.
 */
export declare const isOfficialGithubConnection: (githubProvider: Github) => boolean;
/**
 * Octokit for a connection, in either mode.
 *
 * An official connection authenticates with its stored user token, refreshed
 * locally when it nears expiry. A custom connection keeps signing a JWT with
 * its own app private key.
 */
export declare const authGithub: (githubProvider: Github) => Promise<Octokit>;
export declare const getGithubToken: (octokit: Awaited<ReturnType<typeof authGithub>>) => Promise<string>;
/**
 * Check if a GitHub user has write/admin permissions on a repository
 * This is used to validate PR authors before allowing preview deployments
 */
export declare const checkUserRepositoryPermissions: (githubProvider: Github, owner: string, repo: string, username: string) => Promise<{
    hasWriteAccess: boolean;
    permission: string | null;
}>;
export declare const haveGithubRequirements: (githubProvider: Github) => boolean;
export type ApplicationWithGithub = InferResultType<"applications", {
    github: true;
}>;
export type ComposeWithGithub = InferResultType<"compose", {
    github: true;
}>;
interface CloneGithubRepository {
    appName: string;
    owner: string | null;
    branch: string | null;
    githubId: string | null;
    repository: string | null;
    type?: "application" | "compose";
    enableSubmodules: boolean;
    serverId: string | null;
    outputPathOverride?: string;
    /**
     * Build this exact revision instead of the tip of `branch`.
     *
     * A shallow clone cannot contain an arbitrary commit, so the revision is
     * fetched on its own afterwards. Used by the CI/CD API so a workflow deploys
     * the commit it was triggered for instead of whatever the branch points at.
     */
    commitSha?: string;
}
export declare const cloneGithubRepository: ({ type, ...entity }: CloneGithubRepository) => Promise<string>;
type InstallationRepository = Awaited<ReturnType<Octokit["rest"]["apps"]["listReposAccessibleToInstallation"]>>["data"]["repositories"][number];
/**
 * Repositories an official connection can reach.
 *
 * The user token lists the installations the user belongs to, then the
 * repositories each installation was granted. The result is the intersection
 * of App permissions, installation selection and the user's own access, so it
 * can never be wider than what GitHub allows.
 */
/**
 * Installation id GitHub can be asked about.
 *
 * `githubInstallationId` is a text column, so a row may hold an empty string or
 * a value that is not an installation id. Converting such a value with
 * `Number()` produces `NaN`, and the resulting request to
 * `/user/installations/NaN/repositories` is answered with HTTP 400 — the
 * failure that made repository retrieval impossible. Only a positive integer is
 * a real installation id; anything else falls back to the installations of the
 * authorizing user.
 */
export declare const normalizeGithubInstallationId: (value?: string | null) => number | null;
export declare const listOfficialGithubRepositories: (githubProvider: Github) => Promise<InstallationRepository[]>;
export declare const getGithubRepositories: (githubId?: string) => Promise<{
    id: number;
    node_id: string;
    name: string;
    full_name: string;
    license: {
        key: string;
        name: string;
        url: string | null;
        spdx_id: string | null;
        node_id: string;
        html_url?: string;
    } | null;
    forks: number;
    permissions?: {
        admin: boolean;
        pull: boolean;
        triage?: boolean;
        push: boolean;
        maintain?: boolean;
    };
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
    };
    private: boolean;
    html_url: string;
    description: string | null;
    fork: boolean;
    url: string;
    archive_url: string;
    assignees_url: string;
    blobs_url: string;
    branches_url: string;
    collaborators_url: string;
    comments_url: string;
    commits_url: string;
    compare_url: string;
    contents_url: string;
    contributors_url: string;
    deployments_url: string;
    downloads_url: string;
    events_url: string;
    forks_url: string;
    git_commits_url: string;
    git_refs_url: string;
    git_tags_url: string;
    git_url: string;
    issue_comment_url: string;
    issue_events_url: string;
    issues_url: string;
    keys_url: string;
    labels_url: string;
    languages_url: string;
    merges_url: string;
    milestones_url: string;
    notifications_url: string;
    pulls_url: string;
    releases_url: string;
    ssh_url: string;
    stargazers_url: string;
    statuses_url: string;
    subscribers_url: string;
    subscription_url: string;
    tags_url: string;
    teams_url: string;
    trees_url: string;
    clone_url: string;
    mirror_url: string | null;
    hooks_url: string;
    svn_url: string;
    homepage: string | null;
    language: string | null;
    forks_count: number;
    stargazers_count: number;
    watchers_count: number;
    size: number;
    default_branch: string;
    open_issues_count: number;
    is_template?: boolean;
    topics?: string[];
    has_issues: boolean;
    has_projects: boolean;
    has_wiki: boolean;
    has_pages: boolean;
    has_downloads: boolean;
    has_discussions?: boolean;
    archived: boolean;
    disabled: boolean;
    visibility?: string;
    pushed_at: string | null;
    created_at: string | null;
    updated_at: string | null;
    allow_rebase_merge?: boolean;
    temp_clone_token?: string;
    allow_squash_merge?: boolean;
    allow_auto_merge?: boolean;
    delete_branch_on_merge?: boolean;
    allow_update_branch?: boolean;
    use_squash_pr_title_as_default?: boolean;
    squash_merge_commit_title?: "PR_TITLE" | "COMMIT_OR_PR_TITLE";
    squash_merge_commit_message?: "PR_BODY" | "COMMIT_MESSAGES" | "BLANK";
    merge_commit_title?: "PR_TITLE" | "MERGE_MESSAGE";
    merge_commit_message?: "PR_BODY" | "PR_TITLE" | "BLANK";
    allow_merge_commit?: boolean;
    allow_forking?: boolean;
    web_commit_signoff_required?: boolean;
    open_issues: number;
    watchers: number;
    master_branch?: string;
    starred_at?: string;
    anonymous_access_enabled?: boolean;
}[]>;
export declare const getGithubBranches: (input: z.infer<typeof apiFindGithubBranches>) => Promise<{
    name: string;
    commit: {
        sha: string;
        url: string;
    };
    protected: boolean;
    protection?: {
        url?: string;
        enabled?: boolean;
        required_status_checks?: {
            url?: string;
            enforcement_level?: string;
            contexts: string[];
            checks: {
                context: string;
                app_id: number | null;
            }[];
            contexts_url?: string;
            strict?: boolean;
        };
        enforce_admins?: {
            url: string;
            enabled: boolean;
        };
        required_pull_request_reviews?: {
            url?: string;
            dismissal_restrictions?: {
                users?: {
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
                }[];
                teams?: {
                    id: number;
                    node_id: string;
                    name: string;
                    slug: string;
                    description: string | null;
                    privacy?: string;
                    notification_setting?: string;
                    permission: string;
                    permissions?: {
                        pull: boolean;
                        triage: boolean;
                        push: boolean;
                        maintain: boolean;
                        admin: boolean;
                    };
                    url: string;
                    html_url: string;
                    members_url: string;
                    repositories_url: string;
                    parent: {
                        id: number;
                        node_id: string;
                        url: string;
                        members_url: string;
                        name: string;
                        description: string | null;
                        permission: string;
                        privacy?: string;
                        notification_setting?: string;
                        html_url: string;
                        repositories_url: string;
                        slug: string;
                        ldap_dn?: string;
                    } | null;
                }[];
                apps?: {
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
                }[];
                url?: string;
                users_url?: string;
                teams_url?: string;
            };
            bypass_pull_request_allowances?: {
                users?: {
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
                }[];
                teams?: {
                    id: number;
                    node_id: string;
                    name: string;
                    slug: string;
                    description: string | null;
                    privacy?: string;
                    notification_setting?: string;
                    permission: string;
                    permissions?: {
                        pull: boolean;
                        triage: boolean;
                        push: boolean;
                        maintain: boolean;
                        admin: boolean;
                    };
                    url: string;
                    html_url: string;
                    members_url: string;
                    repositories_url: string;
                    parent: {
                        id: number;
                        node_id: string;
                        url: string;
                        members_url: string;
                        name: string;
                        description: string | null;
                        permission: string;
                        privacy?: string;
                        notification_setting?: string;
                        html_url: string;
                        repositories_url: string;
                        slug: string;
                        ldap_dn?: string;
                    } | null;
                }[];
                apps?: {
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
                }[];
            };
            dismiss_stale_reviews: boolean;
            require_code_owner_reviews: boolean;
            required_approving_review_count?: number;
            require_last_push_approval?: boolean;
        };
        restrictions?: {
            url: string;
            users_url: string;
            teams_url: string;
            apps_url: string;
            users: {
                login?: string;
                id?: number;
                node_id?: string;
                avatar_url?: string;
                gravatar_id?: string;
                url?: string;
                html_url?: string;
                followers_url?: string;
                following_url?: string;
                gists_url?: string;
                starred_url?: string;
                subscriptions_url?: string;
                organizations_url?: string;
                repos_url?: string;
                events_url?: string;
                received_events_url?: string;
                type?: string;
                site_admin?: boolean;
            }[];
            teams: {
                id?: number;
                node_id?: string;
                url?: string;
                html_url?: string;
                name?: string;
                slug?: string;
                description?: string | null;
                privacy?: string;
                notification_setting?: string;
                permission?: string;
                members_url?: string;
                repositories_url?: string;
                parent?: string | null;
            }[];
            apps: {
                id?: number;
                slug?: string;
                node_id?: string;
                owner?: {
                    login?: string;
                    id?: number;
                    node_id?: string;
                    url?: string;
                    repos_url?: string;
                    events_url?: string;
                    hooks_url?: string;
                    issues_url?: string;
                    members_url?: string;
                    public_members_url?: string;
                    avatar_url?: string;
                    description?: string;
                    gravatar_id?: string;
                    html_url?: string;
                    followers_url?: string;
                    following_url?: string;
                    gists_url?: string;
                    starred_url?: string;
                    subscriptions_url?: string;
                    organizations_url?: string;
                    received_events_url?: string;
                    type?: string;
                    site_admin?: boolean;
                };
                name?: string;
                description?: string;
                external_url?: string;
                html_url?: string;
                created_at?: string;
                updated_at?: string;
                permissions?: {
                    metadata?: string;
                    contents?: string;
                    issues?: string;
                    single_file?: string;
                };
                events?: string[];
            }[];
        };
        required_linear_history?: {
            enabled?: boolean;
        };
        allow_force_pushes?: {
            enabled?: boolean;
        };
        allow_deletions?: {
            enabled?: boolean;
        };
        block_creations?: {
            enabled?: boolean;
        };
        required_conversation_resolution?: {
            enabled?: boolean;
        };
        name?: string;
        protection_url?: string;
        required_signatures?: {
            url: string;
            enabled: boolean;
        };
        lock_branch?: {
            enabled?: boolean;
        };
        allow_fork_syncing?: {
            enabled?: boolean;
        };
    };
    protection_url?: string;
}[]>;
/**
 * GitHub implementation of the normalized provider contract.
 *
 * Two credential modes share this adapter: a custom App installation token,
 * and — for the official Aether Mailer App — a user token from the device flow. Each
 * branch differs only where the credential differs (identity, repository list,
 * clone token); branches, tags, commits and permissions reuse the same calls.
 */
export declare const githubGitProviderAdapter: GitProviderAdapter<Github>;
export {};
