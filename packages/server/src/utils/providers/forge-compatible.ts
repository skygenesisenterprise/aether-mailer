import { TRPCError } from "@trpc/server";
import { forgeFetchJson, joinUrl, trimTrailingSlash } from "./forge-http";
import {
	type GitForgeConnectionConfig,
	type GitProviderAdapter,
	type GitProviderRepository,
	type GitProviderRepositoryRef,
	type GitProviderType,
	noGitCapabilities,
} from "./types";

/**
 * Adapter for forges that expose the Gitea API.
 *
 * Forgejo, Codeberg and Gitea share the same `/api/v1` surface today, so they
 * share one implementation. They are still separate provider types with their
 * own defaults and their own capabilities: reusing primitives must not assume
 * full API parity, which is what the issue asks for.
 */

type GiteaRepository = {
	id: number;
	name: string;
	full_name: string;
	private?: boolean;
	default_branch?: string;
	html_url?: string;
	clone_url?: string;
	updated_at?: string;
	owner?: { login?: string };
	permissions?: { admin?: boolean; push?: boolean; pull?: boolean };
};

type GiteaBranch = {
	name: string;
	commit?: { id?: string };
	protected?: boolean;
};

type GiteaTag = { name: string; commit?: { id?: string } };

export interface ForgeCompatibleOptions {
	providerType: GitProviderType;
	/** SaaS endpoint of the forge, used when the connection stores none. */
	defaultUrl: string;
	label: string;
}

export const createForgeCompatibleAdapter = ({
	providerType,
	defaultUrl,
	label,
}: ForgeCompatibleOptions): GitProviderAdapter<GitForgeConnectionConfig> => {
	const base = (config: GitForgeConnectionConfig) =>
		trimTrailingSlash(config.internalUrl || config.baseUrl || defaultUrl);

	const request = <T>(config: GitForgeConnectionConfig, path: string) =>
		forgeFetchJson<T>(joinUrl(base(config), path), {
			label,
			headers: {
				Accept: "application/json",
				Authorization: `token ${config.accessToken ?? ""}`,
			},
		});

	const paginate = async <T>(
		config: GitForgeConnectionConfig,
		path: string,
		limit?: number,
	): Promise<T[]> => {
		const results: T[] = [];
		const pageSize = Math.min(limit ?? 50, 50);
		let page = 1;

		while (true) {
			const separator = path.includes("?") ? "&" : "?";
			const items = await request<T[]>(
				config,
				`${path}${separator}page=${page}&limit=${pageSize}`,
			);

			if (!Array.isArray(items) || items.length === 0) break;
			results.push(...items);

			if (limit && results.length >= limit) return results.slice(0, limit);
			if (items.length < pageSize) break;
			page++;
		}

		return results;
	};

	const normalize = (repository: GiteaRepository): GitProviderRepository => ({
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

	const coordinates = (repository: GitProviderRepositoryRef) => {
		const parts = (repository.fullName ?? "").split("/");
		if (parts.length === 2 && parts[0] && parts[1]) {
			return { owner: parts[0] as string, repo: parts[1] as string };
		}
		if (repository.owner && repository.name) {
			return { owner: repository.owner, repo: repository.name };
		}
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: `A ${label} repository must be identified by \`owner/repo\``,
		});
	};

	const requireToken = (config: GitForgeConnectionConfig) => {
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
		hasRequirements: (config) =>
			!!config.accessToken &&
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
			const user = await request<{
				login: string;
				full_name?: string;
				email?: string;
				avatar_url?: string;
			}>(config, "/api/v1/user");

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
			const repositories = await paginate<GiteaRepository>(
				config,
				"/api/v1/user/repos",
				options?.limit,
			);
			return repositories.map(normalize);
		},

		searchRepositories: async (config, query, options) => {
			requireToken(config);
			const result = await request<{ data?: GiteaRepository[] }>(
				config,
				`/api/v1/repos/search?q=${encodeURIComponent(
					query,
				)}&limit=${Math.min(options?.limit ?? 30, 50)}`,
			);
			return (result.data ?? []).map(normalize);
		},

		getOrganizations: async (config) => {
			requireToken(config);
			const organizations = await request<
				{ id: number; username: string; full_name?: string; avatar_url?: string }[]
			>(config, "/api/v1/user/orgs?limit=50");

			return organizations.map((organization) => ({
				id: String(organization.id),
				name: organization.full_name ?? organization.username,
				slug: organization.username,
				avatarUrl: organization.avatar_url ?? null,
			}));
		},

		getBranches: async (config, repository) => {
			const { owner, repo } = coordinates(repository);
			const branches = await paginate<GiteaBranch>(
				config,
				`/api/v1/repos/${owner}/${repo}/branches`,
			);

			return branches.map((branch) => ({
				name: branch.name,
				commitSha: branch.commit?.id ?? null,
				protected: !!branch.protected,
			}));
		},

		getTags: async (config, repository) => {
			const { owner, repo } = coordinates(repository);
			const tags = await paginate<GiteaTag>(
				config,
				`/api/v1/repos/${owner}/${repo}/tags`,
			);

			return tags.map((tag) => ({
				name: tag.name,
				commitSha: tag.commit?.id ?? null,
			}));
		},

		getCommit: async (config, repository, ref) => {
			const { owner, repo } = coordinates(repository);
			try {
				const commit = await request<{
					sha: string;
					commit?: { message?: string; author?: { name?: string; date?: string } };
					html_url?: string;
				}>(config, `/api/v1/repos/${owner}/${repo}/git/commits/${ref}`);

				return {
					sha: commit.sha,
					shortSha: commit.sha.slice(0, 7),
					message: commit.commit?.message ?? null,
					author: commit.commit?.author?.name ?? null,
					committedAt: commit.commit?.author?.date ?? null,
					webUrl: commit.html_url ?? null,
				};
			} catch (error) {
				if ((error as { code?: string })?.code === "NOT_FOUND") return null;
				throw error;
			}
		},

		getRepositoryPermissions: async (config, repository) => {
			const { owner, repo } = coordinates(repository);
			try {
				const detail = await request<{
					permissions?: { admin?: boolean; push?: boolean; pull?: boolean };
				}>(config, `/api/v1/repos/${owner}/${repo}`);

				return {
					pull: detail.permissions?.pull ?? true,
					push: detail.permissions?.push ?? detail.permissions?.admin ?? false,
				};
			} catch (error) {
				if ((error as { code?: string })?.code === "NOT_FOUND") return null;
				throw error;
			}
		},

		getCloneUrl: async (config, repository) => {
			requireToken(config);
			const { owner, repo } = coordinates(repository);
			const host = trimTrailingSlash(config.internalUrl || config.baseUrl || defaultUrl)
				.replace(/^https?:\/\//, "");
			const protocol = (config.internalUrl || config.baseUrl || defaultUrl).startsWith(
				"http://",
			)
				? "http"
				: "https";
			return `${protocol}://oauth2:${config.accessToken}@${host}/${owner}/${repo}.git`;
		},

		testConnection: async (config) => {
			requireToken(config);
			const repositories = await paginate<GiteaRepository>(
				config,
				"/api/v1/user/repos",
			);
			return { repositoryCount: repositories.length };
		},
	};
};
