import { azureDevOpsGitProviderAdapter } from "./azure-devops.js";
import { bitbucketGitProviderAdapter } from "./bitbucket.js";
import { bitbucketDataCenterGitProviderAdapter } from "./bitbucket-datacenter.js";
import { codebergGitProviderAdapter } from "./codeberg.js";
import { codeCommitGitProviderAdapter } from "./codecommit.js";
import { forgejoGitProviderAdapter } from "./forgejo.js";
import { gerritGitProviderAdapter } from "./gerrit.js";
import { giteaGitProviderAdapter } from "./gitea.js";
import { githubGitProviderAdapter } from "./github.js";
import { gitlabGitProviderAdapter } from "./gitlab.js";
import { secureSourceManagerGitProviderAdapter } from "./secure-source-manager.js";
import { gitProviderTypes, noGitCapabilities, } from "./types.js";
/**
 * Registry of the normalized Git provider adapters, mirroring
 * `utils/dns/index.ts`.
 *
 * Every consumer of a source repository — the settings page, the application
 * repository selector, the deployment pipeline, the CI/CD API — goes through
 * this registry, so adding a provider is a value plus an adapter and never a
 * new `if (provider === ...)` chain in the Product/Application/Deployment code.
 */
const adapters = {
    github: githubGitProviderAdapter,
    gitlab: gitlabGitProviderAdapter,
    bitbucket: bitbucketGitProviderAdapter,
    gitea: giteaGitProviderAdapter,
    forgejo: forgejoGitProviderAdapter,
    codeberg: codebergGitProviderAdapter,
    azuredevops: azureDevOpsGitProviderAdapter,
    bitbucketdatacenter: bitbucketDataCenterGitProviderAdapter,
    gerrit: gerritGitProviderAdapter,
    codecommit: codeCommitGitProviderAdapter,
    securesourcemanager: secureSourceManagerGitProviderAdapter,
};
export const getGitProviderAdapter = (providerType) => {
    const adapter = adapters[providerType];
    if (!adapter) {
        // Unknown provider: a client with no capabilities rather than a crash, so
        // the UI can still render the connection and explain it is unsupported.
        return {
            providerType,
            hasRequirements: () => false,
            getCapabilities: () => noGitCapabilities,
            getUrl: () => null,
            getIdentity: async () => {
                throw new Error(`Git provider "${providerType}" is not supported`);
            },
            getRepositories: async () => [],
            getBranches: async () => [],
            testConnection: async () => {
                throw new Error(`Git provider "${providerType}" is not supported`);
            },
        };
    }
    return adapter;
};
export const getGitProviderCapabilities = (providerType) => getGitProviderAdapter(providerType).getCapabilities();
export const gitProviderLabels = {
    github: "GitHub",
    gitlab: "GitLab",
    bitbucket: "Bitbucket",
    gitea: "Gitea",
    forgejo: "Forgejo",
    codeberg: "Codeberg",
    azuredevops: "Azure DevOps",
    bitbucketdatacenter: "Bitbucket Data Center",
    gerrit: "Gerrit",
    codecommit: "AWS CodeCommit",
    securesourcemanager: "Google Cloud Secure Source Manager",
};
export const listGitProviderDescriptors = () => gitProviderTypes.map((providerType) => {
    const capabilities = getGitProviderCapabilities(providerType);
    return {
        providerType,
        label: gitProviderLabels[providerType],
        capabilities,
        requiresAppAuthorization: capabilities.appAuthorization,
    };
});
export * from "./types.js";
