import { db } from "@aether-mailer/server/db";
import {
	github,
	githubDeviceAuthorization,
	gitProvider,
} from "@aether-mailer/server/db/schema";
import { decryptValue, encryptValue } from "@aether-mailer/server/lib/encryption";
import type { Github } from "@aether-mailer/server/services/github";
import { TRPCError } from "@trpc/server";
import { and, eq, inArray, lt } from "drizzle-orm";
import {
	DEVICE_FLOW_MAX_POLL_INTERVAL_SECONDS,
	GITHUB_DEVICE_FLOW_ENDPOINTS,
	GITHUB_DEVICE_FLOW_SCOPE,
	GITHUB_DEVICE_GRANT_TYPE,
	GITHUB_REFRESH_GRANT_TYPE,
	type GithubDeviceTokenOutcome,
	type GithubInstallationSummary,
	isGithubAccessTokenExpiring,
	nextPollIntervalSeconds,
	OFFICIAL_GITHUB_APP,
	parseGithubDeviceCode,
	parseGithubDeviceTokenResponse,
	parseGithubInstallations,
} from "../utils/providers/github-official";

/**
 * Native GitHub device flow for the official Aether Mailer App (#165).
 *
 * Each instance calls github.com directly with the public client id. Nothing
 * here talks to a Aether Mailer service, needs a public callback URL, or holds a
 * shared client secret. The private key of the App is not used at all: device
 * flow issues a *user* access token, which is a different credential from an
 * installation token (different owner, permissions and lifetime).
 *
 * Secrets stay encrypted at rest. A missing or unreadable token fails closed:
 * the caller gets an explicit error instead of an empty repository list.
 */

const REQUEST_TIMEOUT_MS = 15_000;
const PAGE_SIZE = 100;
const MAX_PAGES = 10;
/** Refresh this long before an access token expires. */
const REFRESH_SKEW_MS = 120_000;

const sealSecret = (value?: string | null): string | null =>
	value ? encryptValue(value) : null;

const openSecret = (value?: string | null): string | null => {
	if (!value) return null;
	try {
		return decryptValue(value);
	} catch {
		// A key rotation must force a reauthorization, never a crash loop.
		return null;
	}
};

interface GithubRequestInit {
	method?: "GET" | "POST";
	headers?: Record<string, string>;
	form?: Record<string, string>;
}

const requestGithub = async <T>(
	url: string,
	init?: GithubRequestInit,
): Promise<T> => {
	const headers: Record<string, string> = {
		Accept: "application/json",
		"User-Agent": "Aether Mailer",
		...init?.headers,
	};
	let body: string | undefined;

	if (init?.form) {
		headers["Content-Type"] = "application/x-www-form-urlencoded";
		body = new URLSearchParams(init.form).toString();
	}

	let response: Response;
	try {
		response = await fetch(url, {
			method: init?.method ?? "GET",
			headers,
			body,
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});
	} catch (error) {
		throw new TRPCError({
			code: "BAD_GATEWAY",
			message: `GitHub could not be reached: ${
				error instanceof Error ? error.message : "network error"
			}`,
		});
	}

	if (!response.ok) {
		throw new TRPCError({
			code: response.status === 401 ? "UNAUTHORIZED" : "BAD_GATEWAY",
			message: `GitHub answered ${response.status}`,
		});
	}

	return (await response.json()) as T;
};

const apiUrl = (path: string) => `${GITHUB_DEVICE_FLOW_ENDPOINTS.api}${path}`;

/**
 * Numeric id of a GitHub account (user or organization).
 *
 * The install page accepts `suggested_target_id` to preselect the account, so a
 * user who already typed the organization in Aether Mailer does not have to pick it
 * again on github.com. Best effort: a private, misspelled or unreachable login
 * returns `null`, and the caller falls back to the plain install page.
 */
export const resolveGithubAccountId = async (
	login?: string | null,
): Promise<number | null> => {
	const account = login?.trim().replace(/^@/, "");
	if (!account) return null;

	try {
		const payload = await requestGithub<{ id?: number }>(
			apiUrl(`/users/${encodeURIComponent(account)}`),
		);
		return typeof payload?.id === "number" ? payload.id : null;
	} catch {
		return null;
	}
};

export interface StartedGithubDeviceFlow {
	sessionId: string;
	userCode: string;
	verificationUri: string;
	expiresAt: string;
	intervalSeconds: number;
}

interface DeviceSessionScope {
	sessionId: string;
	organizationId: string;
	userId: string;
}

const findSession = async ({
	sessionId,
	organizationId,
	userId,
}: DeviceSessionScope) => {
	const session = await db.query.githubDeviceAuthorization.findFirst({
		where: and(
			eq(githubDeviceAuthorization.githubDeviceAuthorizationId, sessionId),
			eq(githubDeviceAuthorization.organizationId, organizationId),
			eq(githubDeviceAuthorization.userId, userId),
		),
	});

	if (!session) {
		// A session of another organization or user is indistinguishable from a
		// missing one: it must not confirm that the id exists.
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "GitHub authorization session not found",
		});
	}

	return session;
};

const findOfficialProvider = async (gitProviderId: string) => {
	const provider = await db.query.github.findFirst({
		where: eq(github.gitProviderId, gitProviderId),
		with: { gitProvider: true },
	});

	if (!provider || provider.githubAppMode !== "official") {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "GitHub provider not found",
		});
	}

	return provider;
};

/**
 * Starts a device authorization, bound to one provider, organization and user.
 *
 * The device code lives encrypted in the database so a restart does not lose a
 * flow that is still pending, and so no in-memory cache can serve it to another
 * request.
 */
export const startGithubDeviceFlow = async (input: {
	gitProviderId: string;
	organizationId: string;
	userId: string;
}): Promise<StartedGithubDeviceFlow> => {
	const provider = await findOfficialProvider(input.gitProviderId);

	if (provider.gitProvider.organizationId !== input.organizationId) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "GitHub provider not found",
		});
	}

	// One live session per provider: a second start cancels the older code.
	await db
		.update(githubDeviceAuthorization)
		.set({ status: "cancelled" })
		.where(
			and(
				eq(githubDeviceAuthorization.gitProviderId, input.gitProviderId),
				eq(githubDeviceAuthorization.status, "pending"),
			),
		);

	const answer = await requestGithub<unknown>(
		GITHUB_DEVICE_FLOW_ENDPOINTS.deviceCode,
		{
			method: "POST",
			form: {
				client_id: OFFICIAL_GITHUB_APP.clientId,
				scope: GITHUB_DEVICE_FLOW_SCOPE,
			},
		},
	);

	const deviceCode = parseGithubDeviceCode(answer);
	const expiresAt = new Date(
		Date.now() + deviceCode.expiresIn * 1000,
	).toISOString();

	const [session] = await db
		.insert(githubDeviceAuthorization)
		.values({
			gitProviderId: input.gitProviderId,
			organizationId: input.organizationId,
			userId: input.userId,
			deviceCode: encryptValue(deviceCode.deviceCode),
			userCode: deviceCode.userCode,
			verificationUri: deviceCode.verificationUri,
			intervalSeconds: deviceCode.intervalSeconds,
			expiresAt,
		})
		.returning();

	if (!session) {
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: "Could not store the GitHub authorization session",
		});
	}

	// Expired and cancelled sessions carry no value; keep the table small.
	await db
		.delete(githubDeviceAuthorization)
		.where(
			and(
				inArray(githubDeviceAuthorization.status, [
					"expired",
					"cancelled",
					"denied",
				]),
				lt(
					githubDeviceAuthorization.expiresAt,
					new Date(Date.now() - 86_400_000).toISOString(),
				),
			),
		)
		.catch(() => undefined);

	return {
		sessionId: session.githubDeviceAuthorizationId,
		userCode: session.userCode,
		verificationUri: session.verificationUri,
		expiresAt: session.expiresAt,
		intervalSeconds: session.intervalSeconds,
	};
};

export type GithubDevicePollResult =
	| {
			status: "pending";
			intervalSeconds: number;
			userCode: string;
			verificationUri: string;
			expiresAt: string;
	  }
	| {
			status: "authorized";
			githubLogin: string | null;
			installations: GithubInstallationSummary[];
	  }
	| { status: "denied" | "expired" | "cancelled" };

const saveUserTokens = async (
	githubId: string,
	outcome: Extract<GithubDeviceTokenOutcome, { kind: "authorized" }>,
) => {
	const expiresAt =
		outcome.expiresIn === null
			? null
			: new Date(Date.now() + outcome.expiresIn * 1000).toISOString();

	await db
		.update(github)
		.set({
			githubUserAccessToken: sealSecret(outcome.accessToken),
			githubUserRefreshToken: sealSecret(outcome.refreshToken),
			githubUserTokenExpiresAt: expiresAt,
			githubReauthorizationRequiredAt: null,
		})
		.where(eq(github.githubId, githubId));
};

export const markGithubReauthorizationRequired = async (githubId: string) => {
	await db
		.update(github)
		.set({
			githubUserAccessToken: null,
			githubUserRefreshToken: null,
			githubUserTokenExpiresAt: null,
			githubReauthorizationRequiredAt: new Date().toISOString(),
		})
		.where(eq(github.githubId, githubId));
};

/**
 * Display name of an account, best effort.
 *
 * An organization exposes `name` on `/orgs/{login}`; a user on `/users/{login}`.
 * A failure is not fatal: the login stays usable as a label.
 */
const fetchAccountDisplayName = async (
	token: string,
	login: string,
	accountType: string,
): Promise<string | null> => {
	const path =
		accountType === "Organization"
			? `/orgs/${encodeURIComponent(login)}`
			: `/users/${encodeURIComponent(login)}`;

	try {
		const data = await requestGithub<{ name?: unknown }>(apiUrl(path), {
			headers: { Authorization: `Bearer ${token}` },
		});
		return typeof data.name === "string" && data.name.trim()
			? data.name.trim()
			: null;
	} catch {
		return null;
	}
};

/**
 * Whether a login is an organization.
 *
 * `/orgs/{login}` answers 200 for an organization and 404 for a user account,
 * which is the only reliable signal available with a user token.
 */
const detectAccountType = async (
	token: string,
	login: string,
): Promise<string> => {
	try {
		await requestGithub<unknown>(apiUrl(`/orgs/${encodeURIComponent(login)}`), {
			headers: { Authorization: `Bearer ${token}` },
		});
		return "Organization";
	} catch {
		return "User";
	}
};

const fetchGithubLogin = async (token: string): Promise<string | null> => {
	const data = await requestGithub<{ login?: unknown }>(apiUrl("/user"), {
		headers: { Authorization: `Bearer ${token}` },
	});

	return typeof data.login === "string" ? data.login : null;
};

interface InstallationListPayload {
	installations?: unknown;
}

const fetchInstallations = async (
	token: string,
): Promise<GithubInstallationSummary[]> => {
	const installations: GithubInstallationSummary[] = [];

	for (let page = 1; page <= MAX_PAGES; page++) {
		const data = await requestGithub<InstallationListPayload>(
			apiUrl(`/user/installations?per_page=${PAGE_SIZE}&page=${page}`),
			{ headers: { Authorization: `Bearer ${token}` } },
		);
		const items = parseGithubInstallations(data);
		installations.push(...items);
		if (items.length < PAGE_SIZE) break;
	}

	return installations;
};

export interface GithubUserRepository {
	id: string;
	fullName: string;
	owner: string | null;
	name: string;
	private: boolean;
	defaultBranch: string | null;
	webUrl: string | null;
	cloneUrl: string | null;
	updatedAt: string | null;
	canPush: boolean | null;
}

interface RepositoryListPayload {
	repositories?: unknown;
}

const asRecord = (value: unknown): Record<string, unknown> =>
	typeof value === "object" && value !== null
		? (value as Record<string, unknown>)
		: {};

/**
 * Repositories of one installation, using the user's token.
 *
 * The user token only sees what the App was granted *and* what the user can
 * access: the intersection is what GitHub returns, so no access is expanded
 * here.
 */
export const listGithubInstallationRepos = async (
	token: string,
	installationId: string,
): Promise<GithubUserRepository[]> => {
	const repositories: GithubUserRepository[] = [];

	for (let page = 1; page <= MAX_PAGES; page++) {
		const data = await requestGithub<RepositoryListPayload>(
			apiUrl(
				`/user/installations/${encodeURIComponent(installationId)}/repositories?per_page=${PAGE_SIZE}&page=${page}`,
			),
			{ headers: { Authorization: `Bearer ${token}` } },
		);
		const rows = Array.isArray(data.repositories) ? data.repositories : [];

		for (const raw of rows) {
			const repository = asRecord(raw);
			const owner = asRecord(repository.owner);

			repositories.push({
				id: String(repository.id ?? ""),
				fullName: String(repository.full_name ?? ""),
				owner: typeof owner.login === "string" ? owner.login : null,
				name: String(repository.name ?? ""),
				private: !!repository.private,
				defaultBranch:
					typeof repository.default_branch === "string"
						? repository.default_branch
						: null,
				webUrl:
					typeof repository.html_url === "string" ? repository.html_url : null,
				cloneUrl:
					typeof repository.clone_url === "string"
						? repository.clone_url
						: null,
				updatedAt:
					typeof repository.updated_at === "string"
						? repository.updated_at
						: null,
				canPush: !!asRecord(repository.permissions).push,
			});
		}

		if (rows.length < PAGE_SIZE) break;
	}

	return repositories;
};

/** Every repository the authorizing user reaches through their installations. */
export const listGithubUserRepositories = async (
	token: string,
	onlyInstallationId?: string | null,
): Promise<GithubUserRepository[]> => {
	const installations = onlyInstallationId
		? [{ installationId: onlyInstallationId }]
		: await fetchInstallations(token);

	const seen = new Set<string>();
	const repositories: GithubUserRepository[] = [];

	for (const installation of installations) {
		const rows = await listGithubInstallationRepos(
			token,
			installation.installationId,
		);
		for (const repository of rows) {
			if (seen.has(repository.fullName)) continue;
			seen.add(repository.fullName);
			repositories.push(repository);
		}
	}

	return repositories;
};

/**
 * Polls one device authorization.
 *
 * A pending answer keeps the session alive; `slow_down` raises the interval and
 * is reported as pending so the client just waits longer. Every other answer
 * terminates the session and is persisted, so a replay cannot resurrect it.
 */
export const pollGithubDeviceFlow = async (
	scope: DeviceSessionScope,
): Promise<GithubDevicePollResult> => {
	const session = await findSession(scope);

	if (session.status === "cancelled") return { status: "cancelled" };
	if (session.status === "denied") return { status: "denied" };
	if (session.status === "expired") return { status: "expired" };
	if (session.status === "authorized") {
		// The client may poll once more after a slow response; report the stored
		// result instead of exchanging the (now dead) device code again.
		const provider = await findOfficialProvider(session.gitProviderId);
		return {
			status: "authorized",
			githubLogin: provider.githubUserLogin,
			installations: await fetchInstallations(
				await getGithubUserToken(provider),
			),
		};
	}

	if (Date.parse(session.expiresAt) <= Date.now()) {
		await db
			.update(githubDeviceAuthorization)
			.set({ status: "expired" })
			.where(
				eq(
					githubDeviceAuthorization.githubDeviceAuthorizationId,
					session.githubDeviceAuthorizationId,
				),
			);
		return { status: "expired" };
	}

	const deviceCode = openSecret(session.deviceCode);
	if (!deviceCode) {
		await db
			.update(githubDeviceAuthorization)
			.set({ status: "expired" })
			.where(
				eq(
					githubDeviceAuthorization.githubDeviceAuthorizationId,
					session.githubDeviceAuthorizationId,
				),
			);
		return { status: "expired" };
	}

	const answer = await requestGithub<unknown>(
		GITHUB_DEVICE_FLOW_ENDPOINTS.token,
		{
			method: "POST",
			form: {
				client_id: OFFICIAL_GITHUB_APP.clientId,
				device_code: deviceCode,
				grant_type: GITHUB_DEVICE_GRANT_TYPE,
			},
		},
	);

	const outcome = parseGithubDeviceTokenResponse(answer);
	const sessionId = session.githubDeviceAuthorizationId;

	if (outcome.kind === "authorized") {
		const provider = await findOfficialProvider(session.gitProviderId);
		const login = await fetchGithubLogin(outcome.accessToken);
		await saveUserTokens(provider.githubId, outcome);
		await db
			.update(github)
			.set({ githubUserLogin: login })
			.where(eq(github.githubId, provider.githubId));
		await db
			.update(githubDeviceAuthorization)
			.set({ status: "authorized" })
			.where(
				eq(githubDeviceAuthorization.githubDeviceAuthorizationId, sessionId),
			);

		const installations = await fetchInstallations(outcome.accessToken);
		return { status: "authorized", githubLogin: login, installations };
	}

	if (outcome.kind === "pending" || outcome.kind === "slowDown") {
		const intervalSeconds =
			outcome.kind === "slowDown"
				? nextPollIntervalSeconds(session.intervalSeconds)
				: session.intervalSeconds;

		await db
			.update(githubDeviceAuthorization)
			.set({
				intervalSeconds: Math.min(
					intervalSeconds,
					DEVICE_FLOW_MAX_POLL_INTERVAL_SECONDS,
				),
				lastPolledAt: new Date().toISOString(),
			})
			.where(
				eq(githubDeviceAuthorization.githubDeviceAuthorizationId, sessionId),
			);

		return {
			status: "pending",
			intervalSeconds,
			userCode: session.userCode,
			verificationUri: session.verificationUri,
			expiresAt: session.expiresAt,
		};
	}

	if (outcome.kind === "expired" || outcome.kind === "denied") {
		await db
			.update(githubDeviceAuthorization)
			.set({ status: outcome.kind })
			.where(
				eq(githubDeviceAuthorization.githubDeviceAuthorizationId, sessionId),
			);
		return { status: outcome.kind };
	}

	// Unknown or configuration errors stay pending: the user can retry, and no
	// half-authorized connection is created.
	throw new TRPCError({
		code: "BAD_GATEWAY",
		message: `GitHub refused the authorization: ${
			outcome.description ?? outcome.error
		}`,
	});
};

export const cancelGithubDeviceFlow = async (
	scope: DeviceSessionScope,
): Promise<{ gitProviderId: string }> => {
	const session = await findSession(scope);

	await db
		.update(githubDeviceAuthorization)
		.set({ status: "cancelled" })
		.where(
			eq(
				githubDeviceAuthorization.githubDeviceAuthorizationId,
				session.githubDeviceAuthorizationId,
			),
		);

	return { gitProviderId: session.gitProviderId };
};

/**
 * Binds the selected installation to the connection, after proving the
 * authorizing user really can reach it.
 */
export const completeGithubDeviceFlow = async (
	scope: DeviceSessionScope & {
		installationId: string;
		/** Organization the operator said they want to link. */
		expectedAccount?: string | null;
	},
): Promise<{
	gitProviderId: string;
	githubId: string;
	accountLogin: string;
}> => {
	const session = await findSession(scope);

	if (session.status !== "authorized") {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Authorize the GitHub account before choosing an installation",
		});
	}

	const provider = await findOfficialProvider(session.gitProviderId);
	const token = await getGithubUserToken(provider);
	const installations = await fetchInstallations(token);
	const selected = installations.find(
		(installation) => installation.installationId === scope.installationId,
	);

	if (!selected) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message:
				"This installation is not accessible to the GitHub account that authorized the connection",
		});
	}

	// The organization name typed in the form is checked against what GitHub
	// reports, never trusted as the account to bind.
	if (
		scope.expectedAccount &&
		scope.expectedAccount.trim().toLowerCase() !==
			selected.accountLogin.toLowerCase()
	) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: `The chosen installation belongs to ${selected.accountLogin}, not ${scope.expectedAccount.trim()}`,
		});
	}

	const displayName = await fetchAccountDisplayName(
		token,
		selected.accountLogin,
		selected.accountType,
	);

	await db
		.update(github)
		.set({
			githubInstallationId: selected.installationId,
			githubOfficialAccountLogin: selected.accountLogin,
			githubOfficialAccountType: selected.accountType,
			githubOfficialAccountName: displayName,
			githubInstallationSuspendedAt: null,
		})
		.where(eq(github.githubId, provider.githubId));

	// The linked GitHub account is the name the providers list shows, instead
	// of a label typed before anyone knows which account will be authorized.
	await db
		.update(gitProvider)
		.set({ name: displayName ?? selected.accountLogin })
		.where(eq(gitProvider.gitProviderId, provider.gitProviderId));

	return {
		gitProviderId: provider.gitProviderId,
		githubId: provider.githubId,
		accountLogin: selected.accountLogin,
	};
};

/**
 * Refreshes the user token. Serialized per connection: GitHub rotates the
 * refresh token on every use, so two parallel refreshes would invalidate each
 * other.
 */
const refreshInFlight = new Map<string, Promise<string>>();

export const refreshGithubUserToken = (
	provider: Github,
	refreshToken: string,
): Promise<string> => {
	const running = refreshInFlight.get(provider.githubId);
	if (running) return running;

	const task = performGithubRefresh(provider, refreshToken).finally(() => {
		refreshInFlight.delete(provider.githubId);
	});
	refreshInFlight.set(provider.githubId, task);
	return task;
};

const performGithubRefresh = async (
	provider: Github,
	refreshToken: string,
): Promise<string> => {
	// Another request may have completed the rotation while this one queued.
	const fresh = await db.query.github.findFirst({
		where: eq(github.githubId, provider.githubId),
	});
	if (
		fresh?.githubUserAccessToken &&
		!isGithubAccessTokenExpiring(fresh.githubUserTokenExpiresAt)
	) {
		const token = openSecret(fresh.githubUserAccessToken);
		if (token) return token;
	}

	const answer = await requestGithub<unknown>(
		GITHUB_DEVICE_FLOW_ENDPOINTS.token,
		{
			method: "POST",
			form: {
				client_id: OFFICIAL_GITHUB_APP.clientId,
				grant_type: GITHUB_REFRESH_GRANT_TYPE,
				refresh_token: refreshToken,
			},
		},
	);

	const outcome = parseGithubDeviceTokenResponse(answer);

	if (outcome.kind === "authorized") {
		await saveUserTokens(provider.githubId, outcome);
		return outcome.accessToken;
	}

	await markGithubReauthorizationRequired(provider.githubId);
	throw new TRPCError({
		code: "UNAUTHORIZED",
		message:
			"GitHub authorization is no longer valid. Reauthorize this connection.",
	});
};

/** Current user token, refreshed first when it is about to expire. */
export const getGithubUserToken = async (provider: Github): Promise<string> => {
	const accessToken = openSecret(provider.githubUserAccessToken);
	if (
		accessToken &&
		!isGithubAccessTokenExpiring(provider.githubUserTokenExpiresAt)
	) {
		return accessToken;
	}

	const refreshToken = openSecret(provider.githubUserRefreshToken);
	if (!refreshToken) {
		await markGithubReauthorizationRequired(provider.githubId);
		throw new TRPCError({
			code: "UNAUTHORIZED",
			message:
				"GitHub authorization expired. Reauthorize this connection with the official Aether Mailer App.",
		});
	}

	return refreshGithubUserToken(provider, refreshToken);
};

/**
 * Fills the display name of the linked account when a row does not have one.
 *
 * Runs from the health check, once per connection: a connection created before
 * the name was stored gets its label without a reauthorization.
 */
export const syncGithubOfficialConnection = async (
	provider: Github,
): Promise<{ accountType: string; name: string | null } | null> => {
	if (provider.githubAppMode !== "official") return null;

	const login = provider.githubOfficialAccountLogin?.trim();
	if (!login) return null;

	const token = await getGithubUserToken(provider);
	const accountType =
		provider.githubOfficialAccountType ??
		(await detectAccountType(token, login));
	const name = await fetchAccountDisplayName(token, login, accountType);

	await db
		.update(github)
		.set({
			githubOfficialAccountType: accountType,
			...(name ? { githubOfficialAccountName: name } : {}),
		})
		.where(eq(github.githubId, provider.githubId));

	if (name) {
		await db
			.update(gitProvider)
			.set({ name })
			.where(eq(gitProvider.gitProviderId, provider.gitProviderId));
	}

	return { accountType, name };
};
