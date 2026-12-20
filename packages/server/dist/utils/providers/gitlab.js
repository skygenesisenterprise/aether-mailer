import { join } from "node:path";
import { paths } from "../../constants/index.js";
import { findGitlabById, updateGitlab, } from "../../services/gitlab.js";
import { TRPCError } from "@trpc/server";
import { quote } from "shell-quote";
import { GIT_PROVIDER_REQUEST_TIMEOUT_MS, noGitCapabilities, } from "./types.js";
export const refreshGitlabToken = async (gitlabProviderId) => {
    const gitlabProvider = await findGitlabById(gitlabProviderId);
    const currentTime = Math.floor(Date.now() / 1000);
    const safetyMargin = 60;
    if (gitlabProvider.expiresAt &&
        currentTime + safetyMargin < gitlabProvider.expiresAt) {
        return;
    }
    // Use internal URL for token refresh when GitLab is on same instance as Aether Mailer
    const baseUrl = gitlabProvider.gitlabInternalUrl || gitlabProvider.gitlabUrl;
    const response = await fetch(`${baseUrl}/oauth/token`, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: gitlabProvider.refreshToken,
            client_id: gitlabProvider.applicationId,
            client_secret: gitlabProvider.secret,
        }),
    });
    if (!response.ok) {
        throw new Error(`Failed to refresh token: ${response.statusText}`);
    }
    const data = await response.json();
    const expiresAt = data.expires_in
        ? Math.floor(Date.now() / 1000) + data.expires_in
        : null;
    await updateGitlab(gitlabProviderId, {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt,
    });
    return data;
};
export const haveGitlabRequirements = (gitlabProvider) => {
    return !!(gitlabProvider?.accessToken && gitlabProvider?.refreshToken);
};
const getErrorCloneRequirements = (entity) => {
    const reasons = [];
    const { gitlabBranch, gitlabOwner, gitlabRepository, gitlabPathNamespace } = entity;
    if (!gitlabRepository)
        reasons.push("1. Repository not assigned.");
    if (!gitlabOwner)
        reasons.push("2. Owner not specified.");
    if (!gitlabBranch)
        reasons.push("3. Branch not defined.");
    if (!gitlabPathNamespace)
        reasons.push("4. Path namespace not defined.");
    return reasons;
};
const getGitlabRepoClone = (gitlab, gitlabPathNamespace) => {
    const url = gitlab?.gitlabInternalUrl || gitlab?.gitlabUrl;
    const repoClone = `${url?.replace(/^https?:\/\//, "")}/${gitlabPathNamespace}.git`;
    return repoClone;
};
const getGitlabCloneUrl = (gitlab, repoClone) => {
    const url = gitlab?.gitlabInternalUrl || gitlab?.gitlabUrl;
    const isSecure = url?.startsWith("https://");
    const cloneUrl = `http${isSecure ? "s" : ""}://oauth2:${gitlab?.accessToken}@${repoClone}`;
    return cloneUrl;
};
export const cloneGitlabRepository = async ({ type = "application", ...entity }) => {
    let command = "set -e;";
    const { appName, gitlabBranch, gitlabId, gitlabPathNamespace, enableSubmodules, serverId, outputPathOverride, } = entity;
    const { COMPOSE_PATH, APPLICATIONS_PATH } = paths(!!serverId);
    if (!gitlabId) {
        command += `echo "Error: ❌ Gitlab Provider not found"; exit 1;`;
        return command;
    }
    await refreshGitlabToken(gitlabId);
    const gitlab = await findGitlabById(gitlabId);
    const requirements = getErrorCloneRequirements(entity);
    // Check if requirements are met
    if (requirements.length > 0) {
        command += `echo "❌ [ERROR] GitLab Repository configuration failed for application: ${appName}"; echo "Reasons:"; echo "${requirements.join("\n")}"; exit 1;`;
        return command;
    }
    const basePath = type === "compose" ? COMPOSE_PATH : APPLICATIONS_PATH;
    const outputPath = outputPathOverride ?? join(basePath, appName, "code");
    command += `rm -rf ${outputPath};`;
    command += `mkdir -p ${outputPath};`;
    const repoClone = getGitlabRepoClone(gitlab, gitlabPathNamespace);
    const cloneUrl = getGitlabCloneUrl(gitlab, repoClone);
    command += `echo ${quote([`Cloning Repo ${repoClone} to ${outputPath}: ✅`])};`;
    command += `git clone --branch ${quote([String(gitlabBranch ?? "")])} --depth 1 ${enableSubmodules ? "--recurse-submodules" : ""} ${quote([String(cloneUrl ?? "")])} ${quote([String(outputPath ?? "")])} --progress;`;
    return command;
};
export const getGitlabRepositories = async (gitlabId) => {
    if (!gitlabId) {
        return [];
    }
    await refreshGitlabToken(gitlabId);
    const gitlabProvider = await findGitlabById(gitlabId);
    const allProjects = await validateGitlabProvider(gitlabProvider);
    const filteredRepos = allProjects.filter((repo) => {
        const { full_path, kind } = repo.namespace;
        const groupName = gitlabProvider.groupName?.toLowerCase();
        if (groupName) {
            return groupName
                .split(",")
                .some((name) => full_path.toLowerCase().startsWith(name.trim().toLowerCase()));
        }
        return kind === "user";
    });
    const mappedRepositories = filteredRepos.map((repo) => {
        return {
            id: repo.id,
            name: repo.name,
            url: repo.path_with_namespace,
            owner: {
                username: repo.namespace.path,
            },
        };
    });
    return mappedRepositories;
};
export const getGitlabBranches = async (input) => {
    if (!input.gitlabId || !input.id || input.id === 0) {
        return [];
    }
    const gitlabProvider = await findGitlabById(input.gitlabId);
    const allBranches = [];
    let page = 1;
    const perPage = 100; // GitLab's max per page is 100
    const baseUrl = (gitlabProvider.gitlabInternalUrl || gitlabProvider.gitlabUrl).replace(/\/+$/, "");
    while (true) {
        const branchesResponse = await fetch(`${baseUrl}/api/v4/projects/${input.id}/repository/branches?page=${page}&per_page=${perPage}`, {
            headers: {
                Authorization: `Bearer ${gitlabProvider.accessToken}`,
            },
        });
        if (!branchesResponse.ok) {
            throw new Error(`Failed to fetch branches: ${branchesResponse.statusText}`);
        }
        const branches = await branchesResponse.json();
        if (branches.length === 0) {
            break;
        }
        allBranches.push(...branches);
        page++;
        // Check if we've reached the total using headers (optional optimization)
        const total = branchesResponse.headers.get("x-total");
        if (total && allBranches.length >= Number.parseInt(total)) {
            break;
        }
    }
    return allBranches;
};
export const testGitlabConnection = async (input) => {
    const { gitlabId, groupName } = input;
    if (!gitlabId) {
        throw new Error("Gitlab provider not found");
    }
    await refreshGitlabToken(gitlabId);
    const gitlabProvider = await findGitlabById(gitlabId);
    const repositories = await validateGitlabProvider(gitlabProvider);
    const filteredRepos = repositories.filter((repo) => {
        const { full_path, kind } = repo.namespace;
        if (groupName) {
            return groupName
                .split(",")
                .some((name) => full_path.toLowerCase().startsWith(name.trim().toLowerCase()));
        }
        return kind === "user";
    });
    return filteredRepos.length;
};
export const validateGitlabProvider = async (gitlabProvider) => {
    try {
        const allProjects = [];
        let page = 1;
        const perPage = 100; // GitLab's max per page is 100
        const baseUrl = (gitlabProvider.gitlabInternalUrl || gitlabProvider.gitlabUrl).replace(/\/+$/, "");
        while (true) {
            const response = await fetch(`${baseUrl}/api/v4/projects?membership=true&page=${page}&per_page=${perPage}`, {
                headers: {
                    Authorization: `Bearer ${gitlabProvider.accessToken}`,
                },
            });
            if (!response.ok) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Failed to fetch repositories: ${response.statusText}`,
                });
            }
            const projects = await response.json();
            if (projects.length === 0) {
                break;
            }
            allProjects.push(...projects);
            page++;
            const total = response.headers.get("x-total");
            if (total && allProjects.length >= Number.parseInt(total)) {
                break;
            }
        }
        return allProjects;
    }
    catch (error) {
        throw error;
    }
};
/**
 * Shared request helper for the GitLab adapter.
 *
 * The internal URL is preferred when present: for a self-hosted GitLab running
 * next to Aether Mailer it avoids a round trip through the public hostname, and it is
 * what token refresh already uses.
 */
const gitlabApiBase = (gitlabProvider) => (gitlabProvider.gitlabInternalUrl || gitlabProvider.gitlabUrl).replace(/\/+$/, "");
const gitlabFetch = async (gitlabProvider, path, init) => {
    const response = await fetch(`${gitlabApiBase(gitlabProvider)}${path}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${gitlabProvider.accessToken}`,
            ...(init?.headers ?? {}),
        },
        signal: AbortSignal.timeout(GIT_PROVIDER_REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
        throw new TRPCError({
            code: response.status === 401 || response.status === 403 ? "UNAUTHORIZED" : "BAD_REQUEST",
            message: `GitLab API ${response.status}: ${response.statusText}`,
        });
    }
    return (await response.json());
};
const normalizeGitlabProject = (project) => ({
    id: String(project.id),
    fullName: project.path_with_namespace,
    owner: project.namespace?.full_path?.split("/")[0] ?? null,
    name: project.name,
    private: !!project.visibility && project.visibility !== "public",
    defaultBranch: project.default_branch ?? null,
    // GitLab branches are addressed by project id, so it has to survive.
    numericId: project.id,
    webUrl: project.web_url ?? null,
    cloneUrl: project.http_url_to_repo ?? null,
    updatedAt: project.last_activity_at ?? null,
    // 30 = Developer, 40 = Maintainer; below that the project is read-only.
    canPush: project.permissions?.project_access?.access_level !== undefined
        ? (project.permissions?.project_access?.access_level ?? 0) >= 30
        : null,
});
/**
 * Resolves the project id a repository reference refers to.
 *
 * GitLab addresses branches and commits by numeric project id, so a reference
 * carrying only `owner/name` is resolved through the search endpoint.
 */
const resolveGitlabProjectId = async (gitlabProvider, repository) => {
    if (repository.id) {
        const numeric = Number(repository.id);
        if (!Number.isNaN(numeric))
            return numeric;
    }
    if (repository.numericId)
        return repository.numericId;
    const fullName = repository.fullName ??
        (repository.owner && repository.name
            ? `${repository.owner}/${repository.name}`
            : null);
    if (!fullName) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "A GitLab project must be identified by its id or its path",
        });
    }
    const project = await gitlabFetch(gitlabProvider, `/api/v4/projects/${encodeURIComponent(fullName)}`);
    return project.id;
};
/**
 * GitLab implementation of the normalized provider contract.
 *
 * The token is refreshed before every call, so an expired OAuth token is not
 * reported as a broken connection: the refresh either succeeds and the health
 * check passes, or fails with an `invalid_grant` the user has to fix by
 * re-authorizing.
 */
export const gitlabGitProviderAdapter = {
    providerType: "gitlab",
    hasRequirements: haveGitlabRequirements,
    getCapabilities: () => ({
        // Explicit matrix: see the note in `githubGitProviderAdapter`.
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
        webhooks: true,
        appAuthorization: true,
    }),
    getUrl: (gitlabProvider) => gitlabProvider.gitlabUrl ?? null,
    getIdentity: async (gitlabProvider) => {
        if (!haveGitlabRequirements(gitlabProvider)) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "GitLab is not authorized yet",
            });
        }
        const user = await gitlabFetch(gitlabProvider, "/api/v4/user");
        return {
            login: user.username,
            name: user.name ?? null,
            email: user.email ?? null,
            avatarUrl: user.avatar_url ?? null,
            url: user.web_url ?? gitlabApiBase(gitlabProvider),
        };
    },
    getRepositories: async (gitlabProvider, options) => {
        if (!haveGitlabRequirements(gitlabProvider))
            return [];
        const allProjects = await validateGitlabProvider(gitlabProvider);
        const filtered = filterGitlabProjects(allProjects, gitlabProvider);
        const limited = options?.limit
            ? filtered.slice(0, options.limit)
            : filtered;
        return limited.map((project) => normalizeGitlabProject(project));
    },
    searchRepositories: async (gitlabProvider, query, options) => {
        const projects = await gitlabFetch(gitlabProvider, `/api/v4/projects?membership=true&search=${encodeURIComponent(query)}&per_page=${Math.min(options?.limit ?? 30, 100)}`);
        return projects.map((project) => normalizeGitlabProject(project));
    },
    getOrganizations: async (gitlabProvider) => {
        const groups = await gitlabFetch(gitlabProvider, "/api/v4/groups?per_page=100");
        return groups.map((group) => ({
            id: String(group.id),
            name: group.name,
            slug: group.full_path,
            avatarUrl: group.avatar_url ?? null,
        }));
    },
    getBranches: async (gitlabProvider, repository) => {
        const projectId = await resolveGitlabProjectId(gitlabProvider, repository);
        return gitlabFetch(gitlabProvider, `/api/v4/projects/${projectId}/repository/branches?per_page=100`).then((branches) => branches.map((branch) => ({
            name: branch.name,
            commitSha: branch.commit?.id ?? null,
            protected: !!branch.protected,
        })));
    },
    getTags: async (gitlabProvider, repository) => {
        const projectId = await resolveGitlabProjectId(gitlabProvider, repository);
        const tags = await gitlabFetch(gitlabProvider, `/api/v4/projects/${projectId}/repository/tags?per_page=100`);
        return tags.map((tag) => ({
            name: tag.name,
            commitSha: tag.commit?.id ?? null,
        }));
    },
    getCommit: async (gitlabProvider, repository, ref) => {
        const projectId = await resolveGitlabProjectId(gitlabProvider, repository);
        try {
            const commit = await gitlabFetch(gitlabProvider, `/api/v4/projects/${projectId}/repository/commits/${ref}`);
            return {
                sha: commit.id,
                shortSha: commit.short_id,
                message: commit.message ?? commit.title ?? null,
                author: commit.author_name ?? null,
                committedAt: commit.authored_date ?? null,
                webUrl: commit.web_url ?? null,
            };
        }
        catch (error) {
            if (error?.code === "BAD_REQUEST")
                return null;
            throw error;
        }
    },
    getRepositoryPermissions: async (gitlabProvider, repository) => {
        const projectId = await resolveGitlabProjectId(gitlabProvider, repository);
        try {
            const project = await gitlabFetch(gitlabProvider, `/api/v4/projects/${projectId}`);
            const accessLevel = project.permissions?.project_access?.access_level;
            return {
                pull: accessLevel !== undefined,
                push: (accessLevel ?? 0) >= 30,
            };
        }
        catch (error) {
            if (error?.code === "BAD_REQUEST")
                return null;
            throw error;
        }
    },
    testConnection: async (gitlabProvider) => {
        if (!haveGitlabRequirements(gitlabProvider)) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "GitLab is not authorized yet",
            });
        }
        const allProjects = await validateGitlabProvider(gitlabProvider);
        return {
            repositoryCount: filterGitlabProjects(allProjects, gitlabProvider).length,
        };
    },
};
/**
 * Applies the provider's group filter, the same rule the dashboard has always
 * used: without a group only the user's own projects are in scope.
 */
const filterGitlabProjects = (projects, gitlabProvider) => {
    const groupName = gitlabProvider.groupName?.toLowerCase();
    return projects.filter((project) => {
        const fullPath = project.path_with_namespace;
        if (!fullPath)
            return false;
        if (groupName) {
            return groupName
                .split(",")
                .some((name) => fullPath.toLowerCase().startsWith(name.trim().toLowerCase()));
        }
        return fullPath.split("/").length === 2;
    });
};
