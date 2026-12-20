import { TRPCError } from "@trpc/server";
import {
	type GitProviderRepositoryRef,
	GIT_PROVIDER_REQUEST_TIMEOUT_MS,
} from "./types";

/**
 * Small HTTP helpers shared by the forge adapters added for issue #165.
 *
 * They exist so each adapter only describes its own dialect (paths, field
 * names) and not the transport: timeout, error mapping and Gerrit's `)]}'`
 * prefix are handled once. No token is ever put in an error message.
 */

export const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

export const joinUrl = (base: string, path: string) =>
	`${trimTrailingSlash(base)}/${path.replace(/^\/+/, "")}`;

interface ForgeRequestOptions {
	method?: "GET" | "POST";
	headers?: Record<string, string>;
	body?: string;
	/** Provider name used in error messages ("Gerrit", "Azure DevOps"). */
	label: string;
}

export const forgeFetchJson = async <T>(
	url: string,
	{ method = "GET", headers, body, label }: ForgeRequestOptions,
): Promise<T> => {
	let response: Response;
	try {
		response = await fetch(url, {
			method,
			headers,
			body,
			signal: AbortSignal.timeout(GIT_PROVIDER_REQUEST_TIMEOUT_MS),
		});
	} catch (error) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: `${label} could not be reached: ${
				error instanceof Error ? error.message : "network error"
			}`,
		});
	}

	if (!response.ok) {
		throw new TRPCError({
			code:
				response.status === 404
					? "NOT_FOUND"
					: response.status === 401 || response.status === 403
						? "UNAUTHORIZED"
						: "BAD_REQUEST",
			message: `${label} API ${response.status}: ${response.statusText}`,
		});
	}

	const text = await response.text();
	// Gerrit prefixes every JSON body with this anti-XSSI token.
	const clean = text.replace(/^\)\]\}'\s*/, "").trim();
	if (!clean) return undefined as T;

	try {
		return JSON.parse(clean) as T;
	} catch {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: `${label} returned a body that is not JSON`,
		});
	}
};

/**
 * Splits a normalized repository reference into the two coordinates almost
 * every forge API needs. `owner` means owner, project, collection or Gerrit
 * project depending on the vendor.
 */
export const splitRepository = (
	repository: GitProviderRepositoryRef,
	label: string,
): { owner: string; name: string } => {
	const fromFullName = (repository.fullName ?? "").split("/");
	if (fromFullName.length === 2 && fromFullName[0] && fromFullName[1]) {
		return { owner: fromFullName[0], name: fromFullName[1] };
	}

	if (repository.owner && repository.name) {
		return { owner: repository.owner, name: repository.name };
	}

	throw new TRPCError({
		code: "BAD_REQUEST",
		message: `A ${label} repository must be identified by \`owner/repository\``,
	});
};

/** True when the error is a 404, so a lookup can answer `null` instead. */
export const forgeIsNotFound = (error: unknown) =>
	(error as { code?: string })?.code === "NOT_FOUND";
