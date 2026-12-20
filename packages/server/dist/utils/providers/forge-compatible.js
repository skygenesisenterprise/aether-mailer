import { TRPCError } from "@trpc/server";
import { forgeFetchJson, joinUrl, trimTrailingSlash } from "./forge-http.js";
import { noGitCapabilities, } from "./types.js";
export const createForgeCompatibleAdapter = ({ providerType, defaultUrl, label, }) => {
    const base = (config) => trimTrailingSlash(config.internalUrl || config.baseUrl || defaultUrl);
    const request = (config, path) => forgeFetchJson(joinUrl(base(config), path), {
        label,
        headers: {
            Accept: "application/json",
            Authorization: `token ${config.accessToken ?? ""}`,
        },
    });
    const paginate = async (config, path, limit) => {
        const results = [];
        const pageSize = Math.min(limit ?? 50, 50);
        let page = 1;
        while (true) {
            const separator = path.includes("?") ? "&" : "?";
            const items = await request(config, `${path}${separator}page=${page}&limit=${pageSize}`);
            if (!Array.isArray(items) || items.length === 0)
                break;
            results.push(...items);
            if (limit && results.length >= limit)
                return results.slice(0, limit);
            if (items.length < pageSize)
                break;
            page++;
        }
        return results;
    };
    const normalize = (repository) => ({
        id: String(repository.id),
        fullName: repository.full_name,
        owner: repository.owner?.login ?? null,
        name: repository.name,
        private: !!repository.private,
        defaultBranch: repository.default_branch ?? null,
        numericId: repository.id,
        webUrl: repository.html_url ?? null,
        cloneUrl: repository.clone_url ?? null,
        updatedAt: repository.updated_at ?? null,
        canPush: repository.permissions?.push ?? null,
    });
    const coordinates = (repository) => {
        const parts = (repository.fullName ?? "").split("/");
        if (parts.length === 2 && parts[0] && parts[1]) {
            return { owner: parts[0], repo: parts[1] };
        }
        if (repository.owner && repository.name) {
            return { owner: repository.owner, repo: repository.name };
        }
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: `A ${label} repository must be identified by \`owner/repo\``,
        });
    };
    const requireToken = (config) => {
        if (!config.accessToken) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: `${label} is not authorized yet`,
            });
        }
    };
    return {
        providerType,
        // A forge without a SaaS default (Forgejo) must also carry its endpoint.
        hasRequirements: (config) => !!config.accessToken &&
            !!(config.baseUrl?.trim() || config.internalUrl?.trim() || defaultUrl),
        getCapabilities: () => ({
            ...noGitCapabilities,
            repositories: true,
            repositorySearch: true,
            branches: true,
            tags: true,
            commits: true,
            repositoryPermissions: true,
            organizations: true,
            organizationRepositories: true,
            privateRepositories: true,
            cloneCredentials: true,
        }),
        getUrl: (config) => config.baseUrl ?? defaultUrl,
        getIdentity: async (config) => {
            requireToken(config);
            const user = await request(config, "/api/v1/user");
            return {
                login: user.login,
                name: user.full_name ?? null,
                email: user.email ?? null,
                avatarUrl: user.avatar_url ?? null,
                url: base(config),
            };
        },
        getRepositories: async (config, options) => {
            requireToken(config);
            const repositories = await paginate(config, "/api/v1/user/repos", options?.limit);
            return repositories.map(normalize);
        },
        searchRepositories: async (config, query, options) => {
            requireToken(config);
            const result = await request(config, `/api/v1/repos/search?q=${encodeURIComponent(query)}&limit=${Math.min(options?.limit ?? 30, 50)}`);
            return (result.data ?? []).map(normalize);
        },
        getOrganizations: async (config) => {
            requireToken(config);
            const organizations = await request(config, "/api/v1/user/orgs?limit=50");
            return organizations.map((organization) => ({
                id: String(organization.id),
                name: organization.full_name ?? organization.username,
                slug: organization.username,
                avatarUrl: organization.avatar_url ?? null,
            }));
        },
        getBranches: async (config, repository) => {
            const { owner, repo } = coordinates(repository);
            const branches = await paginate(config, `/api/v1/repos/${owner}/${repo}/branches`);
            return branches.map((branch) => ({
                name: branch.name,
                commitSha: branch.commit?.id ?? null,
                protected: !!branch.protected,
            }));
        },
        getTags: async (config, repository) => {
            const { owner, repo } = coordinates(repository);
            const tags = await paginate(config, `/api/v1/repos/${owner}/${repo}/tags`);
            return tags.map((tag) => ({
                name: tag.name,
                commitSha: tag.commit?.id ?? null,
            }));
        },
        getCommit: async (config, repository, ref) => {
            const { owner, repo } = coordinates(repository);
            try {
                const commit = await request(config, `/api/v1/repos/${owner}/${repo}/git/commits/${ref}`);
                return {
                    sha: commit.sha,
                    shortSha: commit.sha.slice(0, 7),
                    message: commit.commit?.message ?? null,
                    author: commit.commit?.author?.name ?? null,
                    committedAt: commit.commit?.author?.date ?? null,
                    webUrl: commit.html_url ?? null,
                };
            }
            catch (error) {
                if (error?.code === "NOT_FOUND")
                    return null;
                throw error;
            }
        },
        getRepositoryPermissions: async (config, repository) => {
            const { owner, repo } = coordinates(repository);
            try {
                const detail = await request(config, `/api/v1/repos/${owner}/${repo}`);
                return {
                    pull: detail.permissions?.pull ?? true,
                    push: detail.permissions?.push ?? detail.permissions?.admin ?? false,
                };
            }
            catch (error) {
                if (error?.code === "NOT_FOUND")
                    return null;
                throw error;
            }
        },
        getCloneUrl: async (config, repository) => {
            requireToken(config);
            const { owner, repo } = coordinates(repository);
            const host = trimTrailingSlash(config.internalUrl || config.baseUrl || defaultUrl)
                .replace(/^https?:\/\//, "");
            const protocol = (config.internalUrl || config.baseUrl || defaultUrl).startsWith("http://")
                ? "http"
                : "https";
            return `${protocol}://oauth2:${config.accessToken}@${host}/${owner}/${repo}.git`;
        },
        testConnection: async (config) => {
            requireToken(config);
            const repositories = await paginate(config, "/api/v1/user/repos");
            return { repositoryCount: repositories.length };
        },
    };
};
