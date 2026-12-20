import { TRPCError } from "@trpc/server";
/**
 * Official public Aether Mailer GitHub App (#165).
 *
 * The app is registered once, under `skygenesisenterprise`. Its slug, app id and
 * client id are public identifiers: they appear in the installation URL and in
 * the device flow. The private key, client secret and global webhook secret are
 * **not** here and never ship with a Self image.
 *
 * Each instance authenticates directly against github.com with the device
 * flow, using the public client id only. No shared secret, no callback URL and
 * no centralized Aether Mailer service take part in the flow.
 */
export const OFFICIAL_GITHUB_APP = {
    slug: "aether-mailer",
    appId: 6197887,
    clientId: "Iv23liJtpQnzN0XXm3uy",
    owner: "skygenesisenterprise",
};
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
/**
 * Resolved slug of the official app.
 *
 * Validated so a malformed environment value cannot produce a redirect to an
 * arbitrary path on github.com.
 */
export const getOfficialGithubAppSlug = (env = process.env) => {
    const slug = env.AETHER_MAILER_GITHUB_APP_SLUG?.trim() || OFFICIAL_GITHUB_APP.slug;
    if (!SLUG_PATTERN.test(slug)) {
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "AETHER_MAILER_GITHUB_APP_SLUG must be a GitHub App slug",
        });
    }
    return slug;
};
/** Host of a GitHub endpoint, defaulting to github.com when none is stored. */
export const githubHostOf = (value) => {
    const raw = value?.trim();
    if (!raw)
        return "github.com";
    try {
        const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
        return url.hostname.toLowerCase().replace(/\.+$/, "");
    }
    catch {
        return "";
    }
};
/** True only for the public github.com host, never for GHES or `*.ghe.com`. */
export const isGithubDotCom = (value) => {
    const host = githubHostOf(value);
    return host === "github.com" || host === "www.github.com";
};
/**
 * True when the official App can be used for this endpoint.
 *
 * The device flow needs no local secret and no reachable callback, so the only
 * condition is the public github.com host. A private instance with outbound
 * Internet access qualifies; a GitHub Enterprise host keeps the custom mode.
 */
export const isOfficialGithubAppAvailable = (endpoint) => isGithubDotCom(endpoint);
/**
 * Effective mode for a new connection.
 *
 * Official is the default on github.com; every other host keeps the custom
 * (bring-your-own-app) flow, which is the only one GHES supports.
 */
export const resolveGithubAppMode = (options) => {
    if (options.requested === "custom")
        return "custom";
    if (!isGithubDotCom(options.endpoint))
        return "custom";
    return "official";
};
/**
 * Install URL of the official app.
 *
 * `accountId` is the numeric id of a GitHub user or organization. When it is
 * known, the install page opens on that account instead of asking which one to
 * use, so a user who already typed the organization in Aether Mailer does not pick it
 * twice. GitHub reads `suggested_target_id` on the `/permissions` variant of the
 * page; that page still lets the user choose the repositories.
 */
export const getOfficialGithubInstallUrl = (options) => {
    const slug = options?.slug ?? getOfficialGithubAppSlug();
    const accountId = options?.accountId;
    const url = new URL(accountId
        ? `https://github.com/apps/${slug}/installations/new/permissions`
        : `https://github.com/apps/${slug}/installations/new`);
    if (accountId) {
        url.searchParams.set("suggested_target_id", String(accountId));
    }
    if (options?.state) {
        url.searchParams.set("state", options.state);
    }
    return url.toString();
};
/**
 * Device flow endpoints. Each instance calls them directly: only the public
 * client id is sent, and GitHub answers on the same outbound connection.
 */
export const GITHUB_DEVICE_FLOW_ENDPOINTS = {
    deviceCode: "https://github.com/login/device/code",
    token: "https://github.com/login/oauth/access_token",
    api: "https://api.github.com",
};
/**
 * `offline_access` is the only scope a GitHub App accepts. It asks GitHub for
 * an expiring user access token plus a refresh token, even when the app does
 * not enable expiring tokens by default.
 */
export const GITHUB_DEVICE_FLOW_SCOPE = "offline_access";
export const GITHUB_DEVICE_GRANT_TYPE = "urn:ietf:params:oauth:grant-type:device_code";
export const GITHUB_REFRESH_GRANT_TYPE = "refresh_token";
/** Polling cadence, per RFC 8628 and the answer GitHub sends. */
export const DEVICE_FLOW_DEFAULT_INTERVAL_SECONDS = 5;
export const DEVICE_FLOW_MAX_POLL_INTERVAL_SECONDS = 60;
/** RFC 8628: add five seconds to the interval on `slow_down`. */
export const DEVICE_FLOW_SLOW_DOWN_STEP_SECONDS = 5;
const asRecord = (value) => typeof value === "object" && value !== null
    ? value
    : {};
const asString = (value) => typeof value === "string" && value.length > 0 ? value : null;
const asPositiveInt = (value, fallback) => {
    const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};
/**
 * Reads `POST /login/device/code`.
 *
 * The verification URL comes from GitHub and is passed to the browser as-is:
 * it is shown to the user, never fetched by the server.
 */
export const parseGithubDeviceCode = (payload) => {
    const data = asRecord(payload);
    const deviceCode = asString(data.device_code);
    const userCode = asString(data.user_code);
    const verificationUri = asString(data.verification_uri);
    if (!deviceCode || !userCode || !verificationUri) {
        throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "GitHub returned an incomplete device code",
        });
    }
    return {
        deviceCode,
        userCode,
        verificationUri,
        expiresIn: asPositiveInt(data.expires_in, 900),
        intervalSeconds: Math.min(asPositiveInt(data.interval, DEVICE_FLOW_DEFAULT_INTERVAL_SECONDS), DEVICE_FLOW_MAX_POLL_INTERVAL_SECONDS),
    };
};
/**
 * Reads one answer of `POST /login/oauth/access_token`.
 *
 * GitHub answers 200 even for a pending authorization, so the body decides.
 * Unknown errors are surfaced instead of being retried forever.
 */
export const parseGithubDeviceTokenResponse = (payload) => {
    const data = asRecord(payload);
    const accessToken = asString(data.access_token);
    if (accessToken) {
        const expiresIn = asPositiveInt(data.expires_in, 0);
        return {
            kind: "authorized",
            accessToken,
            refreshToken: asString(data.refresh_token),
            expiresIn: expiresIn > 0 ? expiresIn : null,
            scope: asString(data.scope),
            tokenType: asString(data.token_type),
        };
    }
    const error = asString(data.error);
    switch (error) {
        case "authorization_pending":
            return { kind: "pending" };
        case "slow_down":
            return { kind: "slowDown" };
        case "expired_token":
            return { kind: "expired" };
        case "access_denied":
            return { kind: "denied" };
        default:
            return {
                kind: "error",
                error: error ?? "unknown_error",
                description: asString(data.error_description),
            };
    }
};
/** Next interval after `slow_down`, capped so a session still finishes. */
export const nextPollIntervalSeconds = (current) => Math.min(Math.max(current, DEVICE_FLOW_DEFAULT_INTERVAL_SECONDS) +
    DEVICE_FLOW_SLOW_DOWN_STEP_SECONDS, DEVICE_FLOW_MAX_POLL_INTERVAL_SECONDS);
/**
 * True when a user access token must be refreshed before use.
 *
 * The skew keeps a refresh ahead of an expiry that would otherwise hit in the
 * middle of a clone.
 */
export const isGithubAccessTokenExpiring = (expiresAt, now = Date.now(), skewMs = 120_000) => {
    if (!expiresAt)
        return false;
    const at = Date.parse(expiresAt);
    if (Number.isNaN(at))
        return true;
    return at - skewMs <= now;
};
export const classifyOfficialInstallation = (installation) => {
    if (installation.revokedAt)
        return "revoked";
    if (installation.suspendedAt)
        return "suspended";
    if (installation.organizationApprovalPending)
        return "pendingApproval";
    return "connected";
};
/** Reads `GET /user/installations`. */
export const parseGithubInstallations = (payload) => {
    const data = asRecord(payload);
    const installations = Array.isArray(data.installations)
        ? data.installations
        : [];
    return installations.flatMap((entry) => {
        const row = asRecord(entry);
        const id = row.id;
        if (typeof id !== "number" && typeof id !== "string")
            return [];
        const account = asRecord(row.account);
        const accountLogin = asString(account.login);
        if (!accountLogin)
            return [];
        return [
            {
                installationId: String(id),
                accountLogin,
                accountType: asString(account.type) ?? "User",
                repositorySelection: asString(row.repository_selection) === "all" ? "all" : "selected",
                suspended: !!row.suspended_at,
            },
        ];
    });
};
