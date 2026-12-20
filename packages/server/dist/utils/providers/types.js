/**
 * Normalized Git provider contract.
 *
 * GitHub, GitLab, Bitbucket and Gitea each speak a different dialect, but the
 * rest of Aether Mailer must not: an Application only needs to know that a source
 * repository can be listed, searched, cloned and pinned to a ref. This module is
 * the single place where that translation is described, mirroring the DNS
 * provider adapters in `utils/dns`, so provider differences stay contained in
 * `utils/providers/<provider>.ts` instead of leaking into Projects, Applications
 * and Deployments.
 */
/**
 * Provider types a connection can be made with.
 *
 * Declared here and borrowed by the `gitProviderType` database enum, so the
 * column and the adapter registry always agree on what exists.
 */
/**
 * Forges connected through the shared `git_forge_connection` table (#165).
 *
 * They share one credential shape because none of them has a vendor app flow:
 * an operator-managed endpoint, a namespace and one or two secrets.
 */
export const gitForgeProviderTypes = [
    "forgejo",
    "codeberg",
    "azuredevops",
    "bitbucketdatacenter",
    "gerrit",
    "codecommit",
    "securesourcemanager",
];
export const gitProviderTypes = [
    "github",
    "gitlab",
    "bitbucket",
    "gitea",
    ...gitForgeProviderTypes,
];
/**
 * What a connected provider can do.
 *
 * Capabilities are declared instead of probed: the settings page and the
 * repository selector use them to hide what a provider cannot do, rather than
 * letting a user pick an option that then fails at deploy time.
 */
export const gitProviderCapabilities = [
    /** List the repositories the connection can access. */
    "repositories",
    /** Search repositories server-side. */
    "repositorySearch",
    /** List the branches of a repository. */
    "branches",
    /** List the tags of a repository, so a release ref can be deployed. */
    "tags",
    /** Resolve a ref (branch, tag, sha) to a commit. */
    "commits",
    /** Report whether the connection may push to a repository. */
    "repositoryPermissions",
    /** List the organizations / groups / workspaces of the connection. */
    "organizations",
    /** Repositories of an organization, not only of the connected user. */
    "organizationRepositories",
    /** Private repositories are part of the repository list. */
    "privateRepositories",
    /** Receive provider webhooks for push and pull request events. */
    "webhooks",
    /** Application or installation based authorization (GitHub Apps, OAuth). */
    "appAuthorization",
    /**
     * The connection can build a clone URL with embedded credentials.
     *
     * Without it the provider can still be browsed, but a deployment cannot
     * clone: the source selector must not offer it for a service.
     */
    "cloneCredentials",
];
export const gitProviderCapabilityLabels = {
    repositories: "Repositories",
    repositorySearch: "Repository search",
    branches: "Branches",
    tags: "Tags",
    commits: "Commits",
    repositoryPermissions: "Repository permissions",
    organizations: "Organizations",
    organizationRepositories: "Organization repositories",
    privateRepositories: "Private repositories",
    webhooks: "Webhooks",
    appAuthorization: "App authorization",
    cloneCredentials: "Clone credentials",
};
const allCapabilities = (value) => Object.fromEntries(gitProviderCapabilities.map((capability) => [capability, value]));
/** Every capability disabled — the safe default for an unknown adapter. */
export const noGitCapabilities = allCapabilities(false);
/**
 * Every capability enabled.
 *
 * Kept for completeness, but adapters must declare their own matrix: a new
 * capability added here would otherwise be claimed by every provider that
 * spreads this object, which is exactly the failure this contract prevents.
 */
export const fullGitCapabilities = allCapabilities(true);
/**
 * Classifies a failed health probe.
 *
 * Kept pure (and exported) so the mapping is unit-testable: providers fail with
 * wildly different messages, and the user-facing status has to stay stable.
 */
export const classifyGitProviderFailure = (message) => {
    // The provider was reached but refused the credentials.
    if (/unauthor|forbidden|401|403|bad credentials|invalid token|token expired|revoked|installation|not installed|invalid_grant|invalid api key/i.test(message)) {
        return "misconfigured";
    }
    // The provider could not be contacted at all.
    if (/failed to fetch|fetch failed|enotfound|econnrefused|eai_again|etimedout|timeout|socket hang up|network|dns|getaddrinfo|certificate/i.test(message)) {
        return "unreachable";
    }
    // Anything else is an error we cannot classify; treat it as unreachable so
    // the page shows a retry rather than claiming the connection is fine.
    return "unreachable";
};
/** Message shown when the credentials are incomplete. */
export const gitProviderAuthorizationMessages = {
    github: "Install the GitHub App on the account or organization whose repositories should be deployable.",
    gitlab: "Authorize Aether Mailer again to grant access to your GitLab projects.",
    bitbucket: "Add an Atlassian API token (and account email) to reach the workspace repositories.",
    gitea: "Authorize Aether Mailer again to grant access to your Gitea instance.",
    forgejo: "Add a Forgejo access token whose scopes cover the repositories to deploy.",
    codeberg: "Add a Codeberg access token whose scopes cover the repositories to deploy.",
    azuredevops: "Add an Azure DevOps personal access token with Code (read) scope.",
    bitbucketdatacenter: "Add the Bitbucket Data Center URL and a token or HTTP credentials.",
    gerrit: "Add the Gerrit URL, your username and your HTTP password.",
    codecommit: "Add an AWS access key with CodeCommit read access and the repository region.",
    securesourcemanager: "Add a Google Cloud access token and the instance host of Secure Source Manager.",
};
/** Provider timeout for a health probe, so the page never hangs. */
export const GIT_PROVIDER_REQUEST_TIMEOUT_MS = 15_000;
