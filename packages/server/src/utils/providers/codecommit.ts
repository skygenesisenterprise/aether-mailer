import { createHash, createHmac } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { forgeIsNotFound } from "./forge-http";
import {
	type GitForgeConnectionConfig,
	type GitProviderAdapter,
	noGitCapabilities,
} from "./types";

/**
 * AWS CodeCommit adapter.
 *
 * CodeCommit is an IAM API, not a bearer-token forge: every call is signed with
 * SigV4 and addressed by region. Access key id goes in `username`, secret access
 * key in `clientSecret`, and the optional session token in `refreshToken`.
 *
 * CodeCommit exposes no git-tag endpoint and its clone requires the AWS
 * credential helper, so `tags` and `cloneCredentials` are reported as false.
 * The connection can still be browsed and resolved; it must not be offered as a
 * deployment source until cloning is implemented.
 */

const SERVICE = "codecommit";
const TARGET_PREFIX = "CodeCommit_20150413";

export const codeCommitGitProviderAdapter: GitProviderAdapter<GitForgeConnectionConfig> =
	{
		providerType: "codecommit",

		hasRequirements: (config) =>
			!!(config.username && config.clientSecret && config.region),

		getCapabilities: () => ({
			...noGitCapabilities,
			repositories: true,
			branches: true,
			commits: true,
			privateRepositories: true,
		}),

		getUrl: (config) =>
			config.baseUrl ?? `https://codecommit.${config.region ?? "us-east-1"}.amazonaws.com`,

		getIdentity: async (config) => {
			const user = await call<{ userArn?: string; email?: string }>(config, "GetUser");

			return {
				login: user.userArn?.split("/").pop() ?? config.username ?? "codecommit",
				name: null,
				email: user.email ?? config.email ?? null,
				avatarUrl: null,
				url: config.baseUrl ?? null,
			};
		},

		getRepositories: async (config, options) => {
			const names: string[] = [];
			let nextToken: string | undefined;

			do {
				const page = await call<{
					repositories?: { repositoryName: string; repositoryId?: string }[];
					nextToken?: string;
				}>(
					config,
					"ListRepositories",
					nextToken ? { nextToken } : {},
				);

				for (const repository of page.repositories ?? []) {
					names.push(repository.repositoryName);
				}
				nextToken = page.nextToken;
			} while (nextToken && (!options?.limit || names.length < options.limit));

			const limited = options?.limit ? names.slice(0, options.limit) : names;

			return limited.map((name) => ({
				id: name,
				fullName: name,
				owner: null,
				name,
				private: true,
				defaultBranch: null,
				numericId: null,
				webUrl: null,
				cloneUrl: null,
				updatedAt: null,
				canPush: null,
			}));
		},

		getBranches: async (config, repository) => {
			const name = repositoryName(repository);
			const branches: string[] = [];
			let nextToken: string | undefined;

			do {
				const page = await call<{ branches?: string[]; nextToken?: string }>(
					config,
					"ListBranches",
					{ repositoryName: name, ...(nextToken ? { nextToken } : {}) },
				);
				branches.push(...(page.branches ?? []));
				nextToken = page.nextToken;
			} while (nextToken);

			return branches.map((branch) => ({
				name: branch,
				// ListBranches only returns names; the sha needs one call per branch.
				commitSha: null,
				protected: false,
			}));
		},

		getCommit: async (config, repository, ref) => {
			const name = repositoryName(repository);
			try {
				const result = await call<{
					commit?: {
						commitId: string;
						message?: string;
						author?: { name?: string; date?: string };
					};
				}>(config, "GetCommit", { repositoryName: name, commitId: ref });

				const commit = result.commit;
				if (!commit) return null;

				return {
					sha: commit.commitId,
					shortSha: commit.commitId.slice(0, 7),
					message: commit.message ?? null,
					author: commit.author?.name ?? null,
					committedAt: commit.author?.date ?? null,
					webUrl: null,
				};
			} catch (error) {
				if (forgeIsNotFound(error)) return null;
				throw error;
			}
		},

		getCloneUrl: async () => null,

		testConnection: async (config) => {
			const page = await call<{ repositories?: unknown[] }>(
				config,
				"ListRepositories",
				{},
			);
			return { repositoryCount: (page.repositories ?? []).length };
		},
	};

const repositoryName = (repository: { fullName?: string; name?: string; id?: string }) => {
	const name = repository.name ?? repository.fullName ?? repository.id;
	if (!name) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "A CodeCommit repository must be identified by its name",
		});
	}
	return name;
};

const call = async <T>(
	config: GitForgeConnectionConfig,
	operation: string,
	body: Record<string, unknown> = {},
): Promise<T> => {
	if (!config.username || !config.clientSecret || !config.region) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "CodeCommit needs an access key, a secret key and a region",
		});
	}

	const url = `${config.baseUrl ?? `https://codecommit.${config.region}.amazonaws.com`}/`;
	const payload = JSON.stringify(body);
	const headers = signAwsRequest({
		method: "POST",
		url,
		payload,
		region: config.region,
		service: SERVICE,
		accessKeyId: config.username,
		secretAccessKey: config.clientSecret,
		sessionToken: config.refreshToken ?? undefined,
		extraHeaders: {
			"content-type": "application/x-amz-json-1.1",
			"x-amz-target": `${TARGET_PREFIX}.${operation}`,
		},
	});

	const response = await fetch(url, {
		method: "POST",
		headers,
		body: payload,
		signal: AbortSignal.timeout(15_000),
	});

	if (!response.ok) {
		throw new TRPCError({
			code:
				response.status === 404
					? "NOT_FOUND"
					: response.status === 401 || response.status === 403
						? "UNAUTHORIZED"
						: "BAD_REQUEST",
			message: `CodeCommit API ${response.status}: ${response.statusText}`,
		});
	}

	return (await response.json()) as T;
};

interface SignOptions {
	method: "GET" | "POST";
	url: string;
	payload: string;
	region: string;
	service: string;
	accessKeyId: string;
	secretAccessKey: string;
	sessionToken?: string;
	extraHeaders?: Record<string, string>;
}

/**
 * Minimal SigV4 signing, so the adapter does not pull an AWS SDK into the
 * server bundle for four API calls.
 */
const signAwsRequest = ({
	method,
	url,
	payload,
	region,
	service,
	accessKeyId,
	secretAccessKey,
	sessionToken,
	extraHeaders = {},
}: SignOptions): Record<string, string> => {
	const parsed = new URL(url);
	const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
	const dateStamp = amzDate.slice(0, 8);

	const headers: Record<string, string> = {
		host: parsed.host,
		"x-amz-date": amzDate,
		...extraHeaders,
	};
	if (sessionToken) headers["x-amz-security-token"] = sessionToken;

	const sortedKeys = Object.keys(headers).sort();
	const canonicalHeaders = sortedKeys
		.map((key) => `${key}:${headers[key]?.trim() ?? ""}\n`)
		.join("");
	const signedHeaders = sortedKeys.join(";");

	const canonicalRequest = [
		method,
		parsed.pathname || "/",
		"",
		canonicalHeaders,
		signedHeaders,
		sha256(payload),
	].join("\n");

	const scope = `${dateStamp}/${region}/${service}/aws4_request`;
	const stringToSign = [
		"AWS4-HMAC-SHA256",
		amzDate,
		scope,
		sha256(canonicalRequest),
	].join("\n");

	const signingKey = hmac(
		hmac(hmac(hmac(`AWS4${secretAccessKey}`, dateStamp), region), service),
		"aws4_request",
	);
	const signature = createHmac("sha256", signingKey)
		.update(stringToSign, "utf8")
		.digest("hex");

	return {
		...headers,
		authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
	};
};

const sha256 = (value: string) =>
	createHash("sha256").update(value, "utf8").digest("hex");

const hmac = (key: string | Buffer, value: string) =>
	createHmac("sha256", key).update(value, "utf8").digest();
