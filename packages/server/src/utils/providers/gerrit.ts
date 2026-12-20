import { TRPCError } from "@trpc/server";
import {
	forgeFetchJson,
	forgeIsNotFound,
	joinUrl,
	trimTrailingSlash,
} from "./forge-http";
import {
	type GitForgeConnectionConfig,
	type GitProviderAdapter,
	type GitProviderRepository,
	noGitCapabilities,
} from "./types";

/**
 * Gerrit adapter.
 *
 * Gerrit has projects instead of repositories, changes instead of pull
 * requests, and no cheap "can this account push" endpoint. The adapter therefore
 * reports only what it can answer: project listing, branches, tags, commits and
 * clone credentials. `repositoryPermissions` and `webhooks` stay false rather
 * than pretending the GitHub model maps onto review-trigger semantics.
 */

const PROJECT_PAGE_SIZE = 200;

export const gerritGitProviderAdapter: GitProviderAdapter<GitForgeConnectionConfig> =
	{
		providerType: "gerrit",

		hasRequirements: (config) =>
			!!(config.baseUrl && config.username && config.clientSecret),

		getCapabilities: () => ({
			...noGitCapabilities,
			repositories: true,
			branches: true,
			tags: true,
			commits: true,
			privateRepositories: true,
			cloneCredentials: true,
		}),

		getUrl: (config) => config.baseUrl ?? null,

		getIdentity: async (config) => {
			const account = await request<{
				username?: string;
				name?: string;
				email?: string;
			}>(config, "/accounts/self");

			return {
				login: account.username ?? config.username ?? "gerrit",
				name: account.name ?? null,
				email: account.email ?? config.email ?? null,
				avatarUrl: null,
				url: trimTrailingSlash(config.baseUrl ?? ""),
			};
		},

		getRepositories: async (config, options) => {
			const projects = await listProjects(config);
			const limit = options?.limit ?? projects.length;

			return projects.slice(0, limit).map((name) => ({
				id: name,
				fullName: name,
				owner: name.includes("/") ? (name.split("/")[0] as string) : null,
				name,
				private: true,
				defaultBranch: null,
				numericId: null,
				webUrl: `${trimTrailingSlash(config.baseUrl ?? "")}/admin/repos/${name}`,
				cloneUrl: cloneUrlFor(config, name),
				updatedAt: null,
				canPush: null,
			}));
		},

		getBranches: async (config, repository) => {
			const project = projectName(repository);
			const refs = await request<{ ref: string; revision: string }[]>(
				config,
				`/projects/${encodeURIComponent(project)}/branches/`,
			);

			return (refs ?? []).map((branch) => ({
				name: branch.ref.replace("refs/heads/", ""),
				commitSha: branch.revision ?? null,
				protected: false,
			}));
		},

		getTags: async (config, repository) => {
			const project = projectName(repository);
			const refs = await request<{ ref: string; revision: string }[]>(
				config,
				`/projects/${encodeURIComponent(project)}/tags/`,
			);

			return (refs ?? []).map((tag) => ({
				name: tag.ref.replace("refs/tags/", ""),
				commitSha: tag.revision ?? null,
			}));
		},

		getCommit: async (config, repository, ref) => {
			const project = projectName(repository);
			try {
				const commit = await request<{
					commit: string;
					message?: string;
					author?: { name?: string; timestamp?: number };
				}>(
					config,
					`/projects/${encodeURIComponent(project)}/commits/${encodeURIComponent(ref)}`,
				);

				return {
					sha: commit.commit,
					shortSha: commit.commit.slice(0, 7),
					message: commit.message ?? null,
					author: commit.author?.name ?? null,
					committedAt:
						commit.author?.timestamp != null
							? new Date(commit.author.timestamp * 1000).toISOString()
							: null,
					webUrl: null,
				};
			} catch (error) {
				if (forgeIsNotFound(error)) return null;
				throw error;
			}
		},

		getCloneUrl: async (config, repository) =>
			cloneUrlFor(config, projectName(repository)),

		testConnection: async (config) => {
			const projects = await listProjects(config);
			return { repositoryCount: projects.length };
		},
	};

const cloneUrlFor = (config: GitForgeConnectionConfig, project: string) => {
	if (!config.baseUrl || !config.username || !config.clientSecret) return null;
	const host = trimTrailingSlash(config.baseUrl).replace(/^https?:\/\//, "");
	const protocol = config.baseUrl.startsWith("http://") ? "http" : "https";
	return `${protocol}://${encodeURIComponent(config.username)}:${encodeURIComponent(
		config.clientSecret,
	)}@${host}/a/${project}`;
};

const request = <T>(config: GitForgeConnectionConfig, path: string) => {
	if (!config.baseUrl || !config.username || !config.clientSecret) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Gerrit needs the URL, a username and an HTTP password",
		});
	}

	return forgeFetchJson<T>(joinUrl(`${trimTrailingSlash(config.baseUrl)}/a`, path), {
		label: "Gerrit",
		headers: {
			Accept: "application/json",
			Authorization: `Basic ${Buffer.from(
				`${config.username}:${config.clientSecret}`,
			).toString("base64")}`,
		},
	});
};

/**
 * Lists CODE projects, one page at a time.
 *
 * `/projects/` answers an object keyed by project name, not an array, and the
 * `_more_projects` flag is the only pagination signal Gerrit gives.
 */
const listProjects = async (config: GitForgeConnectionConfig) => {
	const names: string[] = [];
	let skip = 0;

	while (true) {
		const page = await request<Record<string, unknown> & { _more_projects?: boolean }>(
			config,
			`/projects/?n=${PROJECT_PAGE_SIZE}&S=${skip}&type=CODE&d`,
		);

		const pageNames = Object.keys(page).filter((key) => !key.startsWith("_"));
		names.push(...pageNames);

		if (!page._more_projects || pageNames.length === 0) break;
		skip += pageNames.length;
	}

	return names;
};

const projectName = (repository: {
	fullName?: string;
	owner?: string;
	name?: string;
	id?: string;
}) => {
	if (repository.fullName) return repository.fullName;
	if (repository.id) return repository.id;
	if (repository.owner && repository.name) return `${repository.owner}/${repository.name}`;

	throw new TRPCError({
		code: "BAD_REQUEST",
		message: "A Gerrit project must be identified by its name",
	});
};
