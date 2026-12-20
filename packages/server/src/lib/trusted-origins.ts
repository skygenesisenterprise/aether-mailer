import { networkInterfaces } from "node:os";

/**
 * Resolves the origins Better Auth accepts.
 *
 * Better Auth only reads its `trustedOrigins` option: it does not consume
 * `BETTER_AUTH_TRUSTED_ORIGINS` by itself, even though Aether Mailer documents and
 * exports that variable (see `.env.example` and `docker-compose.yml`). The
 * helpers below parse it and merge it with the origins discovered at runtime so
 * a dashboard reached through `localhost`, a LAN address or a public domain can
 * always sign in, call tRPC and complete the auth callbacks.
 */

/** Minimal environment shape, so the helpers stay testable without `process`. */
export type TrustedOriginEnv = Record<string, string | undefined>;

/** Minimal request shape: native `Request` and `{ headers }` both match. */
export interface TrustedOriginRequest {
	headers?: {
		get(name: string): string | null;
	} | null;
}

export interface TrustedOriginsInput {
	/** Request currently being authenticated, when Better Auth provides one. */
	request?: TrustedOriginRequest | null;
	/** Origins saved by the owner (`user.trustedOrigins`). */
	storedOrigins?: readonly string[] | null;
	/** Web server settings (`webServerSettings` row). */
	serverIp?: string | null;
	host?: string | null;
	https?: boolean | null;
	/** Extra origins a caller already knows about (e.g. the auth base URL). */
	extraOrigins?: readonly string[] | null;
	/**
	 * Include loopback and local interface addresses. Enabled for self-hosted
	 * instances, where the dashboard may be opened from the machine itself or
	 * another device on the same network.
	 */
	includeLocalDefaults?: boolean;
	env?: TrustedOriginEnv;
}

const DEFAULT_PORT = "3000";

const trimOrigin = (value: string): string => value.trim().replace(/\/+$/, "");

/**
 * Splits a comma/space separated origin list. Wildcards (`*.example.com`,
 * `https://*.example.com`) are kept as-is: Better Auth supports them.
 */
export const splitTrustedOriginList = (value?: string | null): string[] =>
	(value ?? "")
		.split(/[\s,]+/)
		.map(trimOrigin)
		.filter(Boolean);

const getConfiguredPort = (env: TrustedOriginEnv): string =>
	env.PORT?.trim() || DEFAULT_PORT;

const addOrigin = (origins: Set<string>, value: string | null | undefined) => {
	if (!value) return;
	const origin = trimOrigin(value);
	if (origin) origins.add(origin);
};

/**
 * Adds the protocol + host + port variants a browser may use. A bare host
 * (`192.168.1.10`, `[::1]:3000`) is expanded to HTTP and HTTPS, with and
 * without the configured application port.
 */
const addHostVariants = (
	origins: Set<string>,
	host: string,
	options: { protocol?: string | null; port?: string } = {},
) => {
	const value = host.trim();
	if (!value) return;

	const protocols = options.protocol
		? [options.protocol.replace(/:$/, "")]
		: ["http", "https"];
	for (const protocol of protocols) {
		addOrigin(origins, `${protocol}://${value}`);
	}

	let parsed: URL;
	try {
		parsed = new URL(`http://${value}`);
	} catch {
		return;
	}

	const port = options.port ?? getConfiguredPort(process.env);
	for (const protocol of protocols) {
		addOrigin(origins, `${protocol}://${parsed.hostname}`);
		addOrigin(origins, `${protocol}://${parsed.hostname}:${port}`);
	}
};

/**
 * Origins explicitly listed in `BETTER_AUTH_TRUSTED_ORIGINS`.
 *
 * This is the documented escape hatch when the instance is reached through an
 * address that cannot be inferred from a request (reverse proxy, tunnel,
 * Tailscale, a fixed public IP, ...).
 */
export const getEnvTrustedOrigins = (
	env: TrustedOriginEnv = process.env,
): string[] => splitTrustedOriginList(env.BETTER_AUTH_TRUSTED_ORIGINS);

/** The configured auth base URL is an origin in its own right. */
export const getAuthUrlTrustedOrigins = (
	env: TrustedOriginEnv = process.env,
): string[] => {
	const raw = env.BETTER_AUTH_URL?.trim();
	if (!raw) return [];

	const origins = new Set<string>();
	addOrigin(origins, raw);
	try {
		addOrigin(origins, new URL(raw).origin);
	} catch {}
	return Array.from(origins);
};

const formatHostname = (address: string): string => {
	// IPv6 URLs need brackets; a zone suffix (`%eth0`) is not part of an origin.
	const withoutZone = address.split("%")[0] ?? address;
	return withoutZone.includes(":") ? `[${withoutZone}]` : withoutZone;
};

/**
 * Loopback and local interface origins. Makes the dashboard reachable from
 * `localhost`, `127.0.0.1`, `[::1]` and any address the host owns (LAN, VPN)
 * without having to list every one in the environment.
 */
export const getLocalTrustedOrigins = (
	env: TrustedOriginEnv = process.env,
): string[] => {
	const origins = new Set<string>();
	const port = getConfiguredPort(env);

	for (const hostname of ["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]) {
		addHostVariants(origins, hostname, { port });
	}

	try {
		for (const addresses of Object.values(networkInterfaces())) {
			for (const address of addresses ?? []) {
				addHostVariants(origins, formatHostname(address.address), { port });
			}
		}
	} catch {
		// Interface discovery is best effort; loopback origins remain.
	}

	return Array.from(origins);
};

/** Origins implied by the request the browser actually made. */
export const getRequestTrustedOrigins = (
	request?: TrustedOriginRequest | null,
	env: TrustedOriginEnv = process.env,
): string[] => {
	const headers = request?.headers;
	if (!headers || typeof headers.get !== "function") return [];

	const origins = new Set<string>();
	const port = getConfiguredPort(env);

	const origin = headers.get("origin");
	if (origin) {
		addOrigin(origins, origin);
		try {
			const url = new URL(origin);
			addHostVariants(origins, url.host, { protocol: url.protocol, port });
		} catch {}
	}

	const host = headers.get("host");
	if (host) {
		const proto = headers.get("x-forwarded-proto");
		addHostVariants(origins, host, { protocol: proto, port });
		for (const value of host.split(",")) {
			addHostVariants(origins, value, { protocol: proto, port });
		}
	}

	const forwardedHost = headers.get("x-forwarded-host");
	if (forwardedHost) {
		const proto = headers.get("x-forwarded-proto");
		for (const value of forwardedHost.split(",")) {
			addHostVariants(origins, value, { protocol: proto, port });
		}
	}

	return Array.from(origins);
};

/**
 * Merges every source of trust into the single list Better Auth expects.
 * Deduplication keeps the list small (it is rebuilt on every auth request).
 */
export const buildTrustedOrigins = (
	input: TrustedOriginsInput = {},
): string[] => {
	const env = input.env ?? process.env;
	const origins = new Set<string>();

	for (const origin of input.extraOrigins ?? []) addOrigin(origins, origin);
	for (const origin of getEnvTrustedOrigins(env)) addOrigin(origins, origin);
	for (const origin of getAuthUrlTrustedOrigins(env)) addOrigin(origins, origin);
	for (const origin of input.storedOrigins ?? []) addOrigin(origins, origin);

	for (const origin of getRequestTrustedOrigins(input.request, env)) {
		addOrigin(origins, origin);
	}

	if (input.serverIp) {
		addHostVariants(origins, input.serverIp, {
			port: getConfiguredPort(env),
		});
	}

	if (input.host) {
		addHostVariants(origins, input.host, {
			protocol: input.https ? "https" : undefined,
			port: getConfiguredPort(env),
		});
	}

	if (input.includeLocalDefaults !== false) {
		for (const origin of getLocalTrustedOrigins(env)) addOrigin(origins, origin);
	}

	return Array.from(origins);
};

/**
 * Better Auth passes the `Request` itself to `trustedOrigins`, while internal
 * callers may pass `{ request }`. Accept both shapes.
 */
export const coerceTrustedOriginRequest = (
	input?: Request | TrustedOriginRequest | { request?: TrustedOriginRequest },
): TrustedOriginRequest | null => {
	if (!input) return null;
	const candidate = input as TrustedOriginRequest;
	if (candidate.headers && typeof candidate.headers.get === "function") {
		return candidate;
	}
	const nested = (input as { request?: TrustedOriginRequest }).request;
	return nested?.headers && typeof nested.headers.get === "function"
		? nested
		: null;
};
