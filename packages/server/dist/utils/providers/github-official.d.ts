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
export declare const OFFICIAL_GITHUB_APP: {
    readonly slug: "aether-mailer";
    readonly appId: 6197887;
    readonly clientId: "Iv23liJtpQnzN0XXm3uy";
    readonly owner: "skygenesisenterprise";
};
/** How a GitHub connection obtained its credentials. */
export type GithubAppMode = "official" | "custom";
type Env = Record<string, string | undefined>;
/**
 * Resolved slug of the official app.
 *
 * Validated so a malformed environment value cannot produce a redirect to an
 * arbitrary path on github.com.
 */
export declare const getOfficialGithubAppSlug: (env?: Env) => string;
/** Host of a GitHub endpoint, defaulting to github.com when none is stored. */
export declare const githubHostOf: (value?: string | null) => string;
/** True only for the public github.com host, never for GHES or `*.ghe.com`. */
export declare const isGithubDotCom: (value?: string | null) => boolean;
/**
 * True when the official App can be used for this endpoint.
 *
 * The device flow needs no local secret and no reachable callback, so the only
 * condition is the public github.com host. A private instance with outbound
 * Internet access qualifies; a GitHub Enterprise host keeps the custom mode.
 */
export declare const isOfficialGithubAppAvailable: (endpoint?: string | null) => boolean;
/**
 * Effective mode for a new connection.
 *
 * Official is the default on github.com; every other host keeps the custom
 * (bring-your-own-app) flow, which is the only one GHES supports.
 */
export declare const resolveGithubAppMode: (options: {
    requested?: GithubAppMode | null;
    endpoint?: string | null;
}) => GithubAppMode;
/**
 * Install URL of the official app.
 *
 * `accountId` is the numeric id of a GitHub user or organization. When it is
 * known, the install page opens on that account instead of asking which one to
 * use, so a user who already typed the organization in Aether Mailer does not pick it
 * twice. GitHub reads `suggested_target_id` on the `/permissions` variant of the
 * page; that page still lets the user choose the repositories.
 */
export declare const getOfficialGithubInstallUrl: (options?: {
    slug?: string;
    state?: string;
    accountId?: number | string | null;
}) => string;
/**
 * Device flow endpoints. Each instance calls them directly: only the public
 * client id is sent, and GitHub answers on the same outbound connection.
 */
export declare const GITHUB_DEVICE_FLOW_ENDPOINTS: {
    readonly deviceCode: "https://github.com/login/device/code";
    readonly token: "https://github.com/login/oauth/access_token";
    readonly api: "https://api.github.com";
};
/**
 * `offline_access` is the only scope a GitHub App accepts. It asks GitHub for
 * an expiring user access token plus a refresh token, even when the app does
 * not enable expiring tokens by default.
 */
export declare const GITHUB_DEVICE_FLOW_SCOPE = "offline_access";
export declare const GITHUB_DEVICE_GRANT_TYPE = "urn:ietf:params:oauth:grant-type:device_code";
export declare const GITHUB_REFRESH_GRANT_TYPE = "refresh_token";
/** Polling cadence, per RFC 8628 and the answer GitHub sends. */
export declare const DEVICE_FLOW_DEFAULT_INTERVAL_SECONDS = 5;
export declare const DEVICE_FLOW_MAX_POLL_INTERVAL_SECONDS = 60;
/** RFC 8628: add five seconds to the interval on `slow_down`. */
export declare const DEVICE_FLOW_SLOW_DOWN_STEP_SECONDS = 5;
export interface GithubDeviceCode {
    deviceCode: string;
    userCode: string;
    verificationUri: string;
    expiresIn: number;
    intervalSeconds: number;
}
/**
 * Reads `POST /login/device/code`.
 *
 * The verification URL comes from GitHub and is passed to the browser as-is:
 * it is shown to the user, never fetched by the server.
 */
export declare const parseGithubDeviceCode: (payload: unknown) => GithubDeviceCode;
/** Outcome of one token poll. */
export type GithubDeviceTokenOutcome = {
    kind: "authorized";
    accessToken: string;
    refreshToken: string | null;
    expiresIn: number | null;
    scope: string | null;
    tokenType: string | null;
} | {
    kind: "pending";
} | {
    kind: "slowDown";
} | {
    kind: "expired";
} | {
    kind: "denied";
} | {
    kind: "error";
    error: string;
    description: string | null;
};
/**
 * Reads one answer of `POST /login/oauth/access_token`.
 *
 * GitHub answers 200 even for a pending authorization, so the body decides.
 * Unknown errors are surfaced instead of being retried forever.
 */
export declare const parseGithubDeviceTokenResponse: (payload: unknown) => GithubDeviceTokenOutcome;
/** Next interval after `slow_down`, capped so a session still finishes. */
export declare const nextPollIntervalSeconds: (current: number) => number;
/**
 * True when a user access token must be refreshed before use.
 *
 * The skew keeps a refresh ahead of an expiry that would otherwise hit in the
 * middle of a clone.
 */
export declare const isGithubAccessTokenExpiring: (expiresAt: string | null | undefined, now?: number, skewMs?: number) => boolean;
/**
 * Classifies an installation event for a connection.
 *
 * Pending organization approval must not look connected: GitHub reports the
 * installation before an owner accepts it, and deploying from it would fail.
 */
export type OfficialInstallationStatus = "connected" | "pendingApproval" | "suspended" | "revoked";
export declare const classifyOfficialInstallation: (installation: {
    suspendedAt?: string | null;
    revokedAt?: string | null;
    organizationApprovalPending?: boolean;
}) => OfficialInstallationStatus;
/** Installation of the official app, as returned to the browser. */
export interface GithubInstallationSummary {
    installationId: string;
    accountLogin: string;
    accountType: string;
    repositorySelection: string;
    suspended: boolean;
}
/** Reads `GET /user/installations`. */
export declare const parseGithubInstallations: (payload: unknown) => GithubInstallationSummary[];
export {};
