import { TRPCError } from "@trpc/server";
import { forgeFetchJson, forgeIsNotFound, splitRepository, trimTrailingSlash, } from "./forge-http.js";
import { noGitCapabilities, } from "./types.js";
export const bitbucketDataCenterGitProviderAdapter = {
    providerType: "bitbucketdatacenter",
    hasRequirements: (config) => !!(config.baseUrl && (config.accessToken || (config.username && config.clientSecret))),
    getCapabilities: () => ({
        ...noGitCapabilities,
        repositories: true,
        repositorySearch: true,
        branches: true,
        tags: true,
        commits: true,
        privateRepositories: true,
        // A bearer token cannot be embedded in a clone URL, so cloning is only
        // offered when the connection stores HTTP credentials.
        cloneCredentials: true,
    }),
    getUrl: (config) => config.baseUrl ?? null,
    getIdentity: async (config) => {
        if (config.username) {
            try {
                const user = await request(config, `/users/${encodeURIComponent(config.username)}`);
                return {
                    login: user.slug ?? config.username,
                    name: user.displayName ?? null,
                    email: user.emailAddress ?? config.email ?? null,
                    avatarUrl: null,
                    url: trimTrailingSlash(config.baseUrl ?? ""),
                };
            }
            catch {
                // Reading another account needs admin rights; the configured
                // username is still a truthful answer.
            }
        }
        return {
            login: config.username ?? "bitbucket-datacenter",
            name: null,
            email: config.email ?? null,
            avatarUrl: null,
            url: config.baseUrl,
        };
    },
    getRepositories: async (config, options) => {
        const project = requireProject(config);
        const repositories = await paginate(config, `/projects/${encodeURIComponent(project)}/repos`, options?.limit);
        return repositories.map((repository) => normalizeRepository(repository, project));
    },
    searchRepositories: async (config, query, options) => {
        // Bitbucket Data Center filters through a query language that differs
        // between versions; filtering the available list is stable.
        const project = requireProject(config);
        const repositories = await paginate(config, `/projects/${encodeURIComponent(project)}/repos`, options?.limit);
        const needle = query.toLowerCase();
        return repositories
            .map((repository) => normalizeRepository(repository, project))
            .filter((repository) => repository.fullName.toLowerCase().includes(needle) ||
            repository.name.toLowerCase().includes(needle));
    },
    getBranches: async (config, repository) => {
        const { project, slug } = coordinates(config, repository);
        const branches = await paginate(config, `/projects/${encodeURIComponent(project)}/repos/${encodeURIComponent(slug)}/branches`);
        return branches.map((branch) => ({
            name: branch.displayId,
            commitSha: branch.latestCommit ?? null,
            protected: false,
        }));
    },
    getTags: async (config, repository) => {
        const { project, slug } = coordinates(config, repository);
        const tags = await paginate(config, `/projects/${encodeURIComponent(project)}/repos/${encodeURIComponent(slug)}/tags`);
        return tags.map((tag) => ({
            name: tag.displayId,
            commitSha: tag.latestCommit ?? null,
        }));
    },
    getCommit: async (config, repository, ref) => {
        const { project, slug } = coordinates(config, repository);
        try {
            const commit = await request(config, `/projects/${encodeURIComponent(project)}/repos/${encodeURIComponent(slug)}/commits/${encodeURIComponent(ref)}`);
            return {
                sha: commit.id,
                shortSha: commit.id.slice(0, 7),
                message: commit.message ?? null,
                author: commit.author?.displayName ?? null,
                committedAt: commit.authorTimestamp
                    ? new Date(commit.authorTimestamp).toISOString()
                    : null,
                webUrl: null,
            };
        }
        catch (error) {
            if (forgeIsNotFound(error))
                return null;
            throw error;
        }
    },
    getCloneUrl: async (config, repository) => {
        if (!config.username || !config.clientSecret)
            return null;
        const { project, slug } = coordinates(config, repository);
        const host = trimTrailingSlash(config.internalUrl || config.baseUrl || "")
            .replace(/^https?:\/\//, "");
        const protocol = (config.internalUrl || config.baseUrl || "").startsWith("http://")
            ? "http"
            : "https";
        return `${protocol}://${encodeURIComponent(config.username)}:${encodeURIComponent(config.clientSecret)}@${host}/scm/${project}/${slug}.git`;
    },
    testConnection: async (config) => {
        const project = requireProject(config);
        const repositories = await paginate(config, `/projects/${encodeURIComponent(project)}/repos`);
        return { repositoryCount: repositories.length };
    },
};
const requireProject = (config) => {
    if (!config.baseUrl) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Bitbucket Data Center needs the instance URL",
        });
    }
    if (!config.namespace) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Bitbucket Data Center needs a project key",
        });
    }
    return config.namespace;
};
const request = (config, path) => {
    if (!config.baseUrl) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Bitbucket Data Center needs the instance URL",
        });
    }
    const headers = { Accept: "application/json" };
    if (config.accessToken) {
        headers.Authorization = `Bearer ${config.accessToken}`;
    }
    else if (config.username && config.clientSecret) {
        headers.Authorization = `Basic ${Buffer.from(`${config.username}:${config.clientSecret}`).toString("base64")}`;
    }
    else {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Bitbucket Data Center needs a token or HTTP credentials",
        });
    }
    return forgeFetchJson(`${trimTrailingSlash(config.baseUrl)}/rest/api/1.0${path}`, { label: "Bitbucket Data Center", headers });
};
const paginate = async (config, path, limit) => {
    const results = [];
    let start = 0;
    while (true) {
        const separator = path.includes("?") ? "&" : "?";
        const page = await request(config, `${path}${separator}limit=100&start=${start}`);
        results.push(...(page.values ?? []));
        if (limit && results.length >= limit)
            return results.slice(0, limit);
        if (page.isLastPage !== false || page.nextPageStart === undefined)
            break;
        start = page.nextPageStart;
    }
    return results;
};
const coordinates = (config, repository) => {
    const { owner, name } = splitRepository(repository, "Bitbucket Data Center");
    return { project: owner || requireProject(config), slug: name };
};
const normalizeRepository = (repository, project) => {
    const cloneLink = repository.links?.clone?.find((link) => link.name === "http");
    const selfLink = repository.links?.self?.[0]?.href ?? null;
    return {
        id: `${project}/${repository.slug}`,
        fullName: `${project}/${repository.name}`,
        owner: repository.project?.key ?? project,
        name: repository.name,
        private: !repository.public,
        defaultBranch: null,
        numericId: null,
        webUrl: selfLink,
        cloneUrl: cloneLink?.href ?? null,
        updatedAt: null,
        canPush: null,
    };
};
