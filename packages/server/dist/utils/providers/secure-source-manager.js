import { TRPCError } from "@trpc/server";
import { forgeFetchJson, joinUrl, trimTrailingSlash } from "./forge-http.js";
import { noGitCapabilities, } from "./types.js";
/**
 * Google Cloud Secure Source Manager adapter — repository discovery only.
 *
 * The instance is addressed by its own host and by Google Cloud project plus
 * location, and authentication is a Google Cloud access token.
 *
 * Only the repository listing is enabled. Branch, tag and commit endpoints and
 * the clone URL depend on the instance version and on the git credential
 * helper; they are reported as unsupported (`false`) instead of guessed. The
 * issue requires validating them against the official documentation before
 * advertising them, so this adapter must not be offered as a deployment source.
 */
export const secureSourceManagerGitProviderAdapter = {
    providerType: "securesourcemanager",
    hasRequirements: (config) => !!(config.baseUrl && config.accessToken && config.project && config.location),
    getCapabilities: () => ({
        ...noGitCapabilities,
        repositories: true,
        privateRepositories: true,
    }),
    getUrl: (config) => config.baseUrl ?? null,
    getIdentity: async (config) => ({
        // The API authenticates the token but exposes no account endpoint.
        login: `gcp:${config.project ?? "unknown"}`,
        name: null,
        email: config.email ?? null,
        avatarUrl: null,
        url: config.baseUrl,
    }),
    getRepositories: async (config, options) => {
        const page = await request(config, "repositories");
        const limited = options?.limit
            ? (page.repositories ?? []).slice(0, options.limit)
            : (page.repositories ?? []);
        return limited.map((repository) => {
            // `name` is the full resource path; the last segment is the repo.
            const segments = repository.name.split("/");
            const name = segments[segments.length - 1] ?? repository.name;
            return {
                id: repository.name,
                fullName: name,
                owner: config.project ?? null,
                name,
                private: true,
                defaultBranch: null,
                numericId: null,
                webUrl: null,
                cloneUrl: null,
                updatedAt: null,
                canPush: null,
            };
        });
    },
    getBranches: async () => [],
    testConnection: async (config) => {
        const page = await request(config, "repositories");
        return { repositoryCount: (page.repositories ?? []).length };
    },
};
const request = (config, collection) => {
    if (!config.baseUrl || !config.accessToken || !config.project || !config.location) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Secure Source Manager needs the instance host, a Google Cloud project, a location and an access token",
        });
    }
    return forgeFetchJson(joinUrl(trimTrailingSlash(config.baseUrl), `v1/projects/${encodeURIComponent(config.project)}/locations/${encodeURIComponent(config.location)}/${collection}?pageSize=100`), {
        label: "Secure Source Manager",
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${config.accessToken}`,
        },
    });
};
