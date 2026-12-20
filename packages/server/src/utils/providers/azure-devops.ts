import { TRPCError } from "@trpc/server";
import {
	forgeFetchJson,
	forgeIsNotFound,
	joinUrl,
	splitRepository,
	trimTrailingSlash,
} from "./forge-http";
import {
	type GitForgeConnectionConfig,
	type GitProviderAdapter,
	type GitProviderRepository,
	type GitProviderRepositoryRef,
	noGitCapabilities,
} from "./types";

/**
 * Azure DevOps (Services and Server) adapter.
 *
 * Azure Repos is addressed by organization/collection in the URL and by an
 * immutable repository id in the API, so a repository reference accepts either
 * the id returned by the list or `project/name`. Authentication is a personal
 * access token sent as HTTP Basic, the only credential Azure accepts for both
 * hosted and on-premises deployments.
 */

export const DEFAULT_AZURE_DEVOPS_URL = "https://dev.azure.com";
const API_VERSION = "7.0";

type AzureRepository = {
	id: string;
	name: string;
	project?: { name?: string };
	remoteUrl?: string;
	webUrl?: string;
	defaultBranch?: string;
	size?: number;
};

export const azureDevOpsGitProviderAdapter: GitProviderAdapter<GitForgeConnectionConfig> =
	{
		providerType: "azuredevops",

		hasRequirements: (config) =>
			!!(config.accessToken && config.namespace),

		getCapabilities: () => ({
			...noGitCapabilities,
			repositories: true,
			repositorySearch: true,
			branches: true,
			tags: true,
			commits: true,
			privateRepositories: true,
			cloneCredentials: true,
		}),

		getUrl: (config) => config.baseUrl ?? DEFAULT_AZURE_DEVOPS_URL,

		getIdentity: async (config) => {
			const data = await request<{
				authenticatedUser?: {
					providerDisplayName?: string;
					properties?: { Account?: { $value?: string } };
				};
			}>(config, "/_apis/connectionData");

			const user = data.authenticatedUser;
			return {
				login: user?.properties?.Account?.$value ?? config.username ?? "azure-devops",
				name: user?.providerDisplayName ?? null,
				email: config.email ?? null,
				avatarUrl: null,
				url: baseUrl(config),
			};
		},

		getRepositories: async (config, options) => {
			const data = await request<{ value?: AzureRepository[] }>(
				config,
				"/_apis/git/repositories",
			);
			const repositories = (data.value ?? []).map(normalizeRepository);
			return options?.limit ? repositories.slice(0, options.limit) : repositories;
		},

		searchRepositories: async (config, query, options) => {
			const data = await request<{ value?: AzureRepository[] }>(
				config,
				"/_apis/git/repositories",
			);
			const needle = query.toLowerCase();
			const matches = (data.value ?? [])
				.map(normalizeRepository)
				.filter(
					(repository) =>
						repository.fullName.toLowerCase().includes(needle) ||
						repository.name.toLowerCase().includes(needle),
				);
			return options?.limit ? matches.slice(0, options.limit) : matches;
		},

		getBranches: async (config, repository) => {
			const id = await resolveRepositoryId(config, repository);
			const data = await request<{
				value?: { name: string; objectId: string }[];
			}>(config, `/apis/git/repositories/${id}/refs?filter=heads/`);

			return (data.value ?? [])
				.filter((ref) => ref.name.startsWith("refs/heads/"))
				.map((ref) => ({
					name: ref.name.replace("refs/heads/", ""),
					commitSha: ref.objectId ?? null,
					// Azure branch policies are not exposed by this endpoint.
					protected: false,
				}));
		},

		getTags: async (config, repository) => {
			const id = await resolveRepositoryId(config, repository);
			const data = await request<{
				value?: { name: string; objectId: string }[];
			}>(config, `/apis/git/repositories/${id}/refs?filter=tags/`);

			return (data.value ?? [])
				.filter((ref) => ref.name.startsWith("refs/tags/"))
				.map((ref) => ({
					name: ref.name.replace("refs/tags/", ""),
					commitSha: ref.objectId ?? null,
				}));
		},

		getCommit: async (config, repository, ref) => {
			const id = await resolveRepositoryId(config, repository);
			try {
				const commit = await request<{
					commitId: string;
					comment?: string;
					author?: { name?: string; date?: string };
				}>(config, `/apis/git/repositories/${id}/commits/${encodeURIComponent(ref)}`);

				return {
					sha: commit.commitId,
					shortSha: commit.commitId.slice(0, 7),
					message: commit.comment ?? null,
					author: commit.author?.name ?? null,
					committedAt: commit.author?.date ?? null,
					webUrl: null,
				};
			} catch (error) {
				if (forgeIsNotFound(error)) return null;
				throw error;
			}
		},

		getCloneUrl: async (config, repository) => {
			if (!config.accessToken) return null;
			const { owner, name } = splitRepository(repository, "Azure DevOps");
			const host = trimTrailingSlash(baseUrl(config)).replace(/^https?:\/\//, "");
			const project = owner || config.project || config.namespace;
			if (!project) return null;
			return `https://aether-mailer:${config.accessToken}@${host}/${config.namespace}/${project}/_git/${name}`;
		},

		testConnection: async (config) => {
			const data = await request<{ value?: AzureRepository[] }>(
				config,
				"/_apis/git/repositories",
			);
			return { repositoryCount: (data.value ?? []).length };
		},
	};

const baseUrl = (config: GitForgeConnectionConfig) =>
	trimTrailingSlash(config.internalUrl || config.baseUrl || DEFAULT_AZURE_DEVOPS_URL);

const request = <T>(config: GitForgeConnectionConfig, path: string) => {
	if (!config.accessToken || !config.namespace) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Azure DevOps needs a personal access token and an organization",
		});
	}

	const separator = path.includes("?") ? "&" : "?";
	return forgeFetchJson<T>(
		joinUrl(
			`${baseUrl(config)}/${config.namespace}`,
			`${path}${separator}api-version=${API_VERSION}`,
		),
		{
			label: "Azure DevOps",
			headers: {
				Accept: "application/json",
				Authorization: `Basic ${Buffer.from(`:${config.accessToken}`).toString("base64")}`,
			},
		},
	);
};

const normalizeRepository = (
	repository: AzureRepository,
): GitProviderRepository => {
	const project = repository.project?.name ?? null;

	return {
		id: repository.id,
		// `project/name` keeps the project, which the clone URL needs.
		fullName: project ? `${project}/${repository.name}` : repository.name,
		owner: project,
		name: repository.name,
		private: true,
		defaultBranch: repository.defaultBranch?.replace("refs/heads/", "") ?? null,
		numericId: null,
		webUrl: repository.webUrl ?? null,
		cloneUrl: repository.remoteUrl ?? null,
		updatedAt: null,
		canPush: null,
	};
};

/** Resolves the immutable repository id branch and commit calls need. */
const resolveRepositoryId = async (
	config: GitForgeConnectionConfig,
	repository: GitProviderRepositoryRef,
): Promise<string> => {
	if (repository.id && repository.id.includes("-")) return repository.id;

	const { name } = splitRepository(repository, "Azure DevOps");
	const data = await request<{ value?: AzureRepository[] }>(
		config,
		"/_apis/git/repositories",
	);
	const match = (data.value ?? []).find((candidate) => candidate.name === name);

	if (!match) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: `Azure DevOps repository "${name}" was not found`,
		});
	}

	return match.id;
};
