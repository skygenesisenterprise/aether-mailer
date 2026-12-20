import { join } from "node:path";
import { paths } from "@aether-mailer/server/constants";
import type { apiFindGithubBranches } from "@aether-mailer/server/db/schema";
import { findGithubById, type Github } from "@aether-mailer/server/services/github";
import { getGithubUserToken } from "@aether-mailer/server/services/github-device-flow";
import type { InferResultType } from "@aether-mailer/server/types/with";
import { createAppAuth } from "@octokit/auth-app";
import { TRPCError } from "@trpc/server";
import { Octokit } from "octokit";
import { quote } from "shell-quote";
import type { z } from "zod";
import {
	type GitProviderAdapter,
	type GitProviderRepositoryRef,
	noGitCapabilities,
} from "./types";

export const DEFAULT_GITHUB_URL = "https://github.com";
export const DEFAULT_GITHUB_API_URL = "https://api.github.com";

export const parseGithubBaseUrl = (
	githubUrl?: string | null,
): { url: string } | { error: string } => {
	const raw = githubUrl?.trim();
	if (!raw) {
		return { url: DEFAULT_GITHUB_URL };
	}

	const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw)
		? raw
		: `https://${raw}`;

	let parsed: URL;
	try {
		parsed = new URL(withScheme);
	} catch {
		return { error: `"${raw}" is not a valid URL` };
	}

	if (parsed.protocol !== "https:") {
		return { error: "Only https is supported for GitHub instances" };
	}

	// "acme.ghe.com." resolves the same as "acme.ghe.com", but the trailing dot
	// would slip past the checks below.
	if (parsed.hostname.endsWith(".")) {
		parsed.hostname = parsed.hostname.replace(/\.+$/, "");
	}

	const { hostname } = parsed;

	if (!hostname.includes(".")) {
		return { error: `"${hostname}" is not a fully qualified hostname` };
	}

	return { url: `${parsed.protocol}//${parsed.host}` };
};

export const normalizeGithubUrl = (githubUrl?: string | null): string => {
	const result = parseGithubBaseUrl(githubUrl);
	return "url" in result ? result.url : DEFAULT_GITHUB_URL;
};

export const deriveGithubApiUrl = (githubUrl?: string | null): string => {
	const normalized = normalizeGithubUrl(githubUrl);
	const { protocol, host } = new URL(normalized);

	if (host === "github.com" || host === "www.github.com") {
		return DEFAULT_GITHUB_API_URL;
	}

	// Data residency tenants keep the api. prefix; GHES does not have one.
	if (host === "ghe.com" || host.endsWith(".ghe.com")) {
		return `${protocol}//api.${host}`;
	}

	return `${protocol}//${host}/api/v3`;
};

/**
 * True for a connection of the official public Aether Mailer App.
 *
 * Such a connection holds a GitHub *user* access token obtained with the
 * device flow. It never holds the App private key or client secret, and it
 * does not mint installation tokens: the user token is the credential.
 */
export const isOfficialGithubConnection = (githubProvider: Github) =>
	githubProvider?.githubAppMode === "official";

/**
 * Octokit for a connection, in either mode.
 *
 * An official connection authenticates with its stored user token, refreshed
 * locally when it nears expiry. A custom connection keeps signing a JWT with
 * its own app private key.
 */
export const authGithub = async (githubProvider: Github): Promise<Octokit> => {
	if (!haveGithubRequirements(githubProvider)) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Github Account not configured correctly",
		});
	}

	const baseUrl = deriveGithubApiUrl(githubProvider?.githubUrl);

	if (isOfficialGithubConnection(githubProvider)) {
		const token = await getGithubUserToken(githubProvider);

		return new Octokit({ auth: token, baseUrl });
	}

	return new Octokit({
		authStrategy: createAppAuth,
		auth: {
			appId: githubProvider?.githubAppId || 0,
			privateKey: githubProvider?.githubPrivateKey || "",
			installationId: githubProvider?.githubInstallationId,
		},
		baseUrl,
	});
};

export const getGithubToken = async (
	octokit: Awaited<ReturnType<typeof authGithub>>,
) => {
	const installation = (await octokit.auth({
		type: "installation",
	})) as {
		token: string;
	};

	return installation.token;
};

/**
 * Check if a GitHub user has write/admin permissions on a repository
 * This is used to validate PR authors before allowing preview deployments
 */
export const checkUserRepositoryPermissions = async (
	githubProvider: Github,
	owner: string,
	repo: string,
	username: string,
): Promise<{ hasWriteAccess: boolean; permission: string | null }> => {
	try {
		const octokit = await authGithub(githubProvider);

		// Check if user is a collaborator with write permissions
		const { data: permission } =
			await octokit.rest.repos.getCollaboratorPermissionLevel({
				owner,
				repo,
				username,
			});

		// Allow only users with 'write', 'admin', or 'maintain' permissions
		// Currently exists Read, Triage, Write, Maintain, Admin
		const allowedPermissions = ["write", "admin", "maintain"];
		const hasWriteAccess = allowedPermissions.includes(permission.permission);

		return {
			hasWriteAccess,
			permission: permission.permission,
		};
	} catch (error) {
		// If user is not a collaborator, GitHub API returns 404
		console.warn(
			`User ${username} is not a collaborator of ${owner}/${repo}:`,
			error,
		);
		return {
			hasWriteAccess: false,
			permission: null,
		};
	}
};

export const haveGithubRequirements = (githubProvider: Github) => {
	if (isOfficialGithubConnection(githubProvider)) {
		// Either a live access token or the refresh token that renews it. An
		// installation is chosen after authorization, so it is not required here.
		return !!(
			githubProvider.githubUserAccessToken ||
			githubProvider.githubUserRefreshToken
		);
	}

	if (!githubProvider?.githubInstallationId) return false;

	return !!(githubProvider.githubAppId && githubProvider.githubPrivateKey);
};

const getErrorCloneRequirements = (entity: {
	repository?: string | null;
	owner?: string | null;
	branch?: string | null;
}) => {
	const reasons: string[] = [];
	const { repository, owner, branch } = entity;

	if (!repository) reasons.push("1. Repository not assigned.");
	if (!owner) reasons.push("2. Owner not specified.");
	if (!branch) reasons.push("3. Branch not defined.");

	return reasons;
};

export type ApplicationWithGithub = InferResultType<
	"applications",
	{ github: true }
>;

export type ComposeWithGithub = InferResultType<"compose", { github: true }>;

interface CloneGithubRepository {
	appName: string;
	owner: string | null;
	branch: string | null;
	githubId: string | null;
	repository: string | null;
	type?: "application" | "compose";
	enableSubmodules: boolean;
	serverId: string | null;
	outputPathOverride?: string;
	/**
	 * Build this exact revision instead of the tip of `branch`.
	 *
	 * A shallow clone cannot contain an arbitrary commit, so the revision is
	 * fetched on its own afterwards. Used by the CI/CD API so a workflow deploys
	 * the commit it was triggered for instead of whatever the branch points at.
	 */
	commitSha?: string;
}
export const cloneGithubRepository = async ({
	type = "application",
	...entity
}: CloneGithubRepository) => {
	let command = "set -e;";
	const isCompose = type === "compose";
	const {
		appName,
		repository,
		owner,
		branch,
		githubId,
		enableSubmodules,
		serverId,
		outputPathOverride,
		commitSha,
	} = entity;
	const { APPLICATIONS_PATH, COMPOSE_PATH } = paths(!!serverId);

	if (!githubId) {
		command += `echo "Error: ❌ Github Provider not found"; exit 1;`;

		return command;
	}

	const requirements = getErrorCloneRequirements(entity);

	// Check if requirements are met
	if (requirements.length > 0) {
		command += `echo "GitHub Repository configuration failed for application: ${appName}"; echo "Reasons:"; echo "${requirements.join("\n")}"; exit 1;`;
		return command;
	}

	const githubProvider = await findGithubById(githubId);
	const basePath = isCompose ? COMPOSE_PATH : APPLICATIONS_PATH;
	const outputPath = outputPathOverride ?? join(basePath, appName, "code");
	// Official connections hold a user token instead of an app private key; a
	// custom connection still exchanges its JWT for an installation token.
	const token = isOfficialGithubConnection(githubProvider)
		? await getGithubUserToken(githubProvider)
		: await getGithubToken(await authGithub(githubProvider));
	const cloneBase = new URL(normalizeGithubUrl(githubProvider.githubUrl));
	const repoclone = `${cloneBase.host}/${owner}/${repository}.git`;
	command += `rm -rf ${outputPath};`;
	command += `mkdir -p ${outputPath};`;
	const cloneUrl = `${cloneBase.protocol}//oauth2:${token}@${repoclone}`;

	command += `echo ${quote([`Cloning Repo ${repoclone} to ${outputPath}: ✅`])};`;
	command += `git clone --branch ${quote([String(branch ?? "")])} --depth 1 ${enableSubmodules ? "--recurse-submodules" : ""} ${quote([String(cloneUrl ?? "")])} ${quote([String(outputPath ?? "")])} --progress;`;

	if (commitSha) {
		command += `echo ${quote([`Checking out commit ${commitSha}: ✅`])};`;
		command += `cd ${quote([String(outputPath)])};`;
		command += `git fetch --depth 1 origin ${quote([commitSha])};`;
		command += `git checkout FETCH_HEAD;`;
		command += `git reset --hard FETCH_HEAD;`;
		command += `git submodule update --init --recursive 2>/dev/null || true;`;
	}

	return command;
};

type InstallationRepository = Awaited<
	ReturnType<Octokit["rest"]["apps"]["listReposAccessibleToInstallation"]>
>["data"]["repositories"][number];

/**
 * Repositories an official connection can reach.
 *
 * The user token lists the installations the user belongs to, then the
 * repositories each installation was granted. The result is the intersection
 * of App permissions, installation selection and the user's own access, so it
 * can never be wider than what GitHub allows.
 */
/**
 * Installation id GitHub can be asked about.
 *
 * `githubInstallationId` is a text column, so a row may hold an empty string or
 * a value that is not an installation id. Converting such a value with
 * `Number()` produces `NaN`, and the resulting request to
 * `/user/installations/NaN/repositories` is answered with HTTP 400 — the
 * failure that made repository retrieval impossible. Only a positive integer is
 * a real installation id; anything else falls back to the installations of the
 * authorizing user.
 */
export const normalizeGithubInstallationId = (
	value?: string | null,
): number | null => {
	const raw = value?.trim();
	if (!raw || !/^\d+$/.test(raw)) return null;

	const parsed = Number(raw);
	return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

export const listOfficialGithubRepositories = async (
	githubProvider: Github,
): Promise<InstallationRepository[]> => {
	const octokit = await authGithub(githubProvider);

	const storedInstallationId = normalizeGithubInstallationId(
		githubProvider.githubInstallationId,
	);

	const installationIds: number[] = storedInstallationId
		? [storedInstallationId]
		: (
				(await octokit.paginate("GET /user/installations", {
					per_page: 100,
				})) as unknown as Array<{ id?: number }>
			)
				.map((installation) => Number(installation.id))
				.filter((id) => Number.isFinite(id));

	const seen = new Set<string>();
	const repositories: InstallationRepository[] = [];

	for (const installationId of installationIds) {
		if (!Number.isSafeInteger(installationId) || installationId <= 0) continue;

		const rows = (await octokit.paginate(
			"GET /user/installations/{installation_id}/repositories",
			{ installation_id: installationId, per_page: 100 },
		)) as unknown as InstallationRepository[];

		for (const repository of rows) {
			if (seen.has(repository.full_name)) continue;
			seen.add(repository.full_name);
			repositories.push(repository);
		}
	}

	return repositories;
};

export const getGithubRepositories = async (githubId?: string) => {
	if (!githubId) {
		return [];
	}

	const githubProvider = await findGithubById(githubId);

	if (isOfficialGithubConnection(githubProvider)) {
		return await listOfficialGithubRepositories(githubProvider);
	}

	const octokit = await authGithub(githubProvider);

	const repositories = (await octokit.paginate(
		octokit.rest.apps.listReposAccessibleToInstallation,
	)) as unknown as Awaited<
		ReturnType<typeof octokit.rest.apps.listReposAccessibleToInstallation>
	>["data"]["repositories"];

	return repositories;
};

export const getGithubBranches = async (
	input: z.infer<typeof apiFindGithubBranches>,
) => {
	if (!input.githubId) {
		return [];
	}
	const githubProvider = await findGithubById(input.githubId);

	const octokit = await authGithub(githubProvider);

	const branches = (await octokit.paginate(octokit.rest.repos.listBranches, {
		owner: input.owner,
		repo: input.repo,
	})) as unknown as Awaited<
		ReturnType<typeof octokit.rest.repos.listBranches>
	>["data"];

	return branches;
};

/**
 * GitHub implementation of the normalized provider contract.
 *
 * Two credential modes share this adapter: a custom App installation token,
 * and — for the official Aether Mailer App — a user token from the device flow. Each
 * branch differs only where the credential differs (identity, repository list,
 * clone token); branches, tags, commits and permissions reuse the same calls.
 */
export const githubGitProviderAdapter: GitProviderAdapter<Github> = {
	providerType: "github",

	hasRequirements: haveGithubRequirements,

	getCapabilities: () => ({
		// Declared explicitly on purpose: a capability added to the contract must
		// be granted here after the adapter implements it, never inherited.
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

	getUrl: (githubProvider) => normalizeGithubUrl(githubProvider.githubUrl),

	getIdentity: async (githubProvider) => {
		if (!haveGithubRequirements(githubProvider)) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "The GitHub App is not installed yet",
			});
		}

		if (isOfficialGithubConnection(githubProvider)) {
			// The user token names the person who authorized the connection: this
			// is a real identity, not a synthetic installation label.
			const octokit = await authGithub(githubProvider);
			const { data } = await octokit.rest.users.getAuthenticated();

			return {
				login: data.login,
				name: data.name ?? null,
				email: data.email ?? null,
				avatarUrl: data.avatar_url ?? null,
				url: data.html_url ?? null,
			};
		}

		const baseUrl = deriveGithubApiUrl(githubProvider.githubUrl);
		const octokit = new Octokit({
			authStrategy: createAppAuth,
			auth: {
				appId: githubProvider.githubAppId,
				privateKey: githubProvider.githubPrivateKey,
			},
			baseUrl,
		});

		const { data } = await octokit.rest.apps.getInstallation({
			installation_id: Number(githubProvider.githubInstallationId),
		});

		const account = data.account as {
			login?: string;
			avatar_url?: string;
			html_url?: string;
		};

		return {
			login:
				account.login ?? `installation-${githubProvider.githubInstallationId}`,
			name: data.app_slug ?? null,
			email: null,
			avatarUrl: account.avatar_url ?? null,
			url: account.html_url ?? null,
		};
	},

	getRepositories: async (githubProvider, options) => {
		if (isOfficialGithubConnection(githubProvider)) {
			const repositories = await listOfficialGithubRepositories(githubProvider);

			return repositories
				.slice(0, options?.limit ?? undefined)
				.map((repository) => ({
					id: String(repository.id),
					fullName: repository.full_name,
					owner: repository.owner?.login ?? null,
					name: repository.name,
					private: !!repository.private,
					defaultBranch: repository.default_branch ?? null,
					numericId: null,
					webUrl: repository.html_url ?? null,
					cloneUrl: repository.clone_url ?? null,
					updatedAt: repository.updated_at ?? null,
					canPush: repository.permissions?.push ?? null,
				}));
		}

		const octokit = await authGithub(githubProvider);
		const repositories = (await octokit.paginate(
			octokit.rest.apps.listReposAccessibleToInstallation,
			options?.limit ? { per_page: Math.min(options.limit, 100) } : undefined,
		)) as unknown as Awaited<
			ReturnType<typeof octokit.rest.apps.listReposAccessibleToInstallation>
		>["data"]["repositories"];

		return repositories.map((repository) => ({
			id: String(repository.id),
			fullName: repository.full_name,
			owner: repository.owner?.login ?? null,
			name: repository.name,
			private: !!repository.private,
			defaultBranch: repository.default_branch ?? null,
			numericId: null,
			webUrl: repository.html_url ?? null,
			cloneUrl: repository.clone_url ?? null,
			updatedAt: repository.updated_at ?? null,
			canPush: repository.permissions?.push ?? null,
		}));
	},

	searchRepositories: async (githubProvider, query, options) => {
		const octokit = await authGithub(githubProvider);
		const { data } = await octokit.rest.search.repos({
			q: query,
			per_page: Math.min(options?.limit ?? 30, 100),
		});

		return data.items.map((repository) => ({
			id: String(repository.id),
			fullName: repository.full_name,
			owner: repository.owner?.login ?? null,
			name: repository.name,
			private: !!repository.private,
			defaultBranch: repository.default_branch ?? null,
			numericId: null,
			webUrl: repository.html_url ?? null,
			cloneUrl: repository.clone_url ?? null,
			updatedAt: repository.updated_at ?? null,
			canPush: repository.permissions?.push ?? null,
		}));
	},

	getOrganizations: async (githubProvider) => {
		const octokit = await authGithub(githubProvider);
		const { data } = await octokit.rest.orgs.listForAuthenticatedUser();

		return data.map((organization) => ({
			id: String(organization.id),
			// `GET /user/orgs` only returns the slug, not a display name.
			name: organization.login,
			slug: organization.login,
			avatarUrl: organization.avatar_url ?? null,
		}));
	},

	getBranches: async (githubProvider, repository) => {
		const { owner, repo } = resolveRepositoryCoordinates(repository);
		const octokit = await authGithub(githubProvider);
		const branches = (await octokit.paginate(octokit.rest.repos.listBranches, {
			owner,
			repo,
		})) as unknown as Awaited<
			ReturnType<typeof octokit.rest.repos.listBranches>
		>["data"];

		return branches.map((branch) => ({
			name: branch.name,
			commitSha: branch.commit?.sha ?? null,
			protected: !!branch.protected,
		}));
	},

	getTags: async (githubProvider, repository) => {
		const { owner, repo } = resolveRepositoryCoordinates(repository);
		const octokit = await authGithub(githubProvider);
		const tags = (await octokit.paginate(octokit.rest.repos.listTags, {
			owner,
			repo,
			per_page: 100,
		})) as unknown as Awaited<
			ReturnType<typeof octokit.rest.repos.listTags>
		>["data"];

		return tags.map((tag) => ({
			name: tag.name,
			commitSha: tag.commit?.sha ?? null,
		}));
	},

	getCommit: async (githubProvider, repository, ref) => {
		const { owner, repo } = resolveRepositoryCoordinates(repository);
		const octokit = await authGithub(githubProvider);

		try {
			const { data } = await octokit.rest.repos.getBranch({
				owner,
				repo,
				branch: ref,
			});
			return {
				sha: data.commit.sha,
				shortSha: data.commit.sha.slice(0, 7),
				message: data.commit.commit?.message ?? null,
				author:
					data.commit.commit?.author?.name ?? data.commit.author?.login ?? null,
				committedAt: data.commit.commit?.author?.date ?? null,
				webUrl: data.commit.html_url ?? null,
			};
		} catch (error) {
			if (isNotFound(error)) return null;
			throw error;
		}
	},

	getRepositoryPermissions: async (githubProvider, repository) => {
		const { owner, repo } = resolveRepositoryCoordinates(repository);
		const octokit = await authGithub(githubProvider);

		try {
			const { data } = await octokit.rest.repos.get({ owner, repo });
			return {
				pull: !!data.permissions?.pull,
				push: !!data.permissions?.push,
			};
		} catch (error) {
			if (isNotFound(error)) return null;
			throw error;
		}
	},

	testConnection: async (githubProvider) => {
		if (!haveGithubRequirements(githubProvider)) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "The GitHub App is not installed yet",
			});
		}

		// Listing repositories is the check that matters: HTTP 200 on an empty
		// installation would still be useless for a deployment.
		if (isOfficialGithubConnection(githubProvider)) {
			const repositories = await listOfficialGithubRepositories(githubProvider);
			return { repositoryCount: repositories.length };
		}

		const octokit = await authGithub(githubProvider);
		const repositories = (await octokit.paginate(
			octokit.rest.apps.listReposAccessibleToInstallation,
		)) as unknown as Awaited<
			ReturnType<typeof octokit.rest.apps.listReposAccessibleToInstallation>
		>["data"]["repositories"];

		return { repositoryCount: repositories.length };
	},
};

/**
 * Splits a repository reference into the `owner`/`repo` pair every GitHub call
 * needs, accepting both the id returned by the repository list and the
 * `owner/name` shown in the UI.
 */
const resolveRepositoryCoordinates = (
	repository: GitProviderRepositoryRef,
): { owner: string; repo: string } => {
	const fullName = repository.fullName;
	if (fullName && fullName.includes("/")) {
		const [owner, repo] = fullName.split("/");
		return { owner: owner as string, repo: repo as string };
	}

	if (repository.owner && repository.name) {
		return { owner: repository.owner, repo: repository.name };
	}

	throw new TRPCError({
		code: "BAD_REQUEST",
		message: "A repository must be identified by `owner/name` or by its id",
	});
};

const isNotFound = (error: unknown) => {
	const status = (error as { status?: number })?.status;
	return status === 404;
};
