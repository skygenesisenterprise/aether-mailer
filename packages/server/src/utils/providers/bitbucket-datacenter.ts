import { TRPCError } from "@trpc/server";
import {
	forgeFetchJson,
	forgeIsNotFound,
	splitRepository,
	trimTrailingSlash,
} from "./forge-http";
import {
	type GitForgeConnectionConfig,
	type GitProviderAdapter,
	type GitProviderRepository,
	noGitCapabilities,
} from "./types";

/**
 * Bitbucket Data Center adapter (self-hosted, version-aware REST).
 *
 * Different product from Bitbucket Cloud: a configurable host, `/scm/` clone
 * paths, `start`/`nextPageStart` pagination and project-scoped repositories.
 * Sharing the Cloud adapter would have meant guessing which API answered, so
 * this is a separate implementation.
 */

type DataCenterPage<T> = {
	values?: T[];
	isLastPage?: boolean;
	nextPageStart?: number;
};

type DataCenterRepository = {
	slug: string;
	name: string;
	public?: boolean;
	project?: { key?: string; name?: string };
	links?: { self?: { href?: string }[]; clone?: { href?: string; name?: string }[] };
};

export const bitbucketDataCenterGitProviderAdapter: GitProviderAdapter<GitForgeConnectionConfig> =
	{
		providerType: "bitbucketdatacenter",

		hasRequirements: (config) =>
			!!(config.baseUrl && (config.accessToken || (config.username && config.clientSecret))),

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
					const user = await request<{
						slug?: string;
						displayName?: string;
						emailAddress?: string;
					}>(config, `/users/${encodeURIComponent(config.username)}`);

					return {
						login: user.slug ?? config.username,
						name: user.displayName ?? null,
						email: user.emailAddress ?? config.email ?? null,
						avatarUrl: null,
						url: trimTrailingSlash(config.baseUrl ?? ""),
					};
				} catch {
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
			const repositories = await paginate<DataCenterRepository>(
				config,
				`/projects/${encodeURIComponent(project)}/repos`,
				options?.limit,
			);
			return repositories.map((repository) => normalizeRepository(repository, project));
		},

		searchRepositories: async (config, query, options) => {
			// Bitbucket Data Center filters through a query language that differs
			// between versions; filtering the available list is stable.
			const project = requireProject(config);
			const repositories = await paginate<DataCenterRepository>(
				config,
				`/projects/${encodeURIComponent(project)}/repos`,
				options?.limit,
			);
			const needle = query.toLowerCase();
			return repositories
				.map((repository) => normalizeRepository(repository, project))
				.filter(
					(repository) =>
						repository.fullName.toLowerCase().includes(needle) ||
						repository.name.toLowerCase().includes(needle),
				);
		},

		getBranches: async (config, repository) => {
			const { project, slug } = coordinates(config, repository);
			const branches = await paginate<{
				displayId: string;
				latestCommit?: string;
				isDefault?: boolean;
			}>(
				config,
				`/projects/${encodeURIComponent(project)}/repos/${encodeURIComponent(slug)}/branches`,
			);

			return branches.map((branch) => ({
				name: branch.displayId,
				commitSha: branch.latestCommit ?? null,
				protected: false,
			}));
		},

		getTags: async (config, repository) => {
			const { project, slug } = coordinates(config, repository);
			const tags = await paginate<{ displayId: string; latestCommit?: string }>(
				config,
				`/projects/${encodeURIComponent(project)}/repos/${encodeURIComponent(slug)}/tags`,
			);

			return tags.map((tag) => ({
				name: tag.displayId,
				commitSha: tag.latestCommit ?? null,
			}));
		},

		getCommit: async (config, repository, ref) => {
			const { project, slug } = coordinates(config, repository);
			try {
				const commit = await request<{
					id: string;
					message?: string;
					author?: { displayName?: string };
					authorTimestamp?: number;
				}>(
					config,
					`/projects/${encodeURIComponent(project)}/repos/${encodeURIComponent(slug)}/commits/${encodeURIComponent(ref)}`,
				);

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
			} catch (error) {
				if (forgeIsNotFound(error)) return null;
				throw error;
			}
		},

		getCloneUrl: async (config, repository) => {
			if (!config.username || !config.clientSecret) return null;
			const { project, slug } = coordinates(config, repository);
			const host = trimTrailingSlash(config.internalUrl || config.baseUrl || "")
				.replace(/^https?:\/\//, "");
			const protocol = (config.internalUrl || config.baseUrl || "").startsWith(
				"http://",
			)
				? "http"
				: "https";
			return `${protocol}://${encodeURIComponent(config.username)}:${encodeURIComponent(
				config.clientSecret,
			)}@${host}/scm/${project}/${slug}.git`;
		},

		testConnection: async (config) => {
			const project = requireProject(config);
			const repositories = await paginate<DataCenterRepository>(
				config,
				`/projects/${encodeURIComponent(project)}/repos`,
			);
			return { repositoryCount: repositories.length };
		},
	};

const requireProject = (config: GitForgeConnectionConfig) => {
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

const request = <T>(config: GitForgeConnectionConfig, path: string) => {
	if (!config.baseUrl) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Bitbucket Data Center needs the instance URL",
		});
	}

	const headers: Record<string, string> = { Accept: "application/json" };
	if (config.accessToken) {
		headers.Authorization = `Bearer ${config.accessToken}`;
	} else if (config.username && config.clientSecret) {
		headers.Authorization = `Basic ${Buffer.from(
			`${config.username}:${config.clientSecret}`,
		).toString("base64")}`;
	} else {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Bitbucket Data Center needs a token or HTTP credentials",
		});
	}

	return forgeFetchJson<T>(
		`${trimTrailingSlash(config.baseUrl)}/rest/api/1.0${path}`,
		{ label: "Bitbucket Data Center", headers },
	);
};

const paginate = async <T>(
	config: GitForgeConnectionConfig,
	path: string,
	limit?: number,
): Promise<T[]> => {
	const results: T[] = [];
	let start = 0;

	while (true) {
		const separator = path.includes("?") ? "&" : "?";
		const page = await request<DataCenterPage<T>>(
			config,
			`${path}${separator}limit=100&start=${start}`,
		);
		results.push(...(page.values ?? []));

		if (limit && results.length >= limit) return results.slice(0, limit);
		if (page.isLastPage !== false || page.nextPageStart === undefined) break;
		start = page.nextPageStart;
	}

	return results;
};

const coordinates = (
	config: GitForgeConnectionConfig,
	repository: Parameters<NonNullable<GitProviderAdapter["getBranches"]>>[1],
) => {
	const { owner, name } = splitRepository(repository, "Bitbucket Data Center");
	return { project: owner || requireProject(config), slug: name };
};

const normalizeRepository = (
	repository: DataCenterRepository,
	project: string,
): GitProviderRepository => {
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
