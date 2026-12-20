import type { Github } from "../services/github.js";
import { type GithubInstallationSummary } from "../utils/providers/github-official.js";
/**
 * Numeric id of a GitHub account (user or organization).
 *
 * The install page accepts `suggested_target_id` to preselect the account, so a
 * user who already typed the organization in Aether Mailer does not have to pick it
 * again on github.com. Best effort: a private, misspelled or unreachable login
 * returns `null`, and the caller falls back to the plain install page.
 */
export declare const resolveGithubAccountId: (login?: string | null) => Promise<number | null>;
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
/**
 * Starts a device authorization, bound to one provider, organization and user.
 *
 * The device code lives encrypted in the database so a restart does not lose a
 * flow that is still pending, and so no in-memory cache can serve it to another
 * request.
 */
export declare const startGithubDeviceFlow: (input: {
    gitProviderId: string;
    organizationId: string;
    userId: string;
}) => Promise<StartedGithubDeviceFlow>;
export type GithubDevicePollResult = {
    status: "pending";
    intervalSeconds: number;
    userCode: string;
    verificationUri: string;
    expiresAt: string;
} | {
    status: "authorized";
    githubLogin: string | null;
    installations: GithubInstallationSummary[];
} | {
    status: "denied" | "expired" | "cancelled";
};
export declare const markGithubReauthorizationRequired: (githubId: string) => Promise<void>;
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
/**
 * Repositories of one installation, using the user's token.
 *
 * The user token only sees what the App was granted *and* what the user can
 * access: the intersection is what GitHub returns, so no access is expanded
 * here.
 */
export declare const listGithubInstallationRepos: (token: string, installationId: string) => Promise<GithubUserRepository[]>;
/** Every repository the authorizing user reaches through their installations. */
export declare const listGithubUserRepositories: (token: string, onlyInstallationId?: string | null) => Promise<GithubUserRepository[]>;
/**
 * Polls one device authorization.
 *
 * A pending answer keeps the session alive; `slow_down` raises the interval and
 * is reported as pending so the client just waits longer. Every other answer
 * terminates the session and is persisted, so a replay cannot resurrect it.
 */
export declare const pollGithubDeviceFlow: (scope: DeviceSessionScope) => Promise<GithubDevicePollResult>;
export declare const cancelGithubDeviceFlow: (scope: DeviceSessionScope) => Promise<{
    gitProviderId: string;
}>;
/**
 * Binds the selected installation to the connection, after proving the
 * authorizing user really can reach it.
 */
export declare const completeGithubDeviceFlow: (scope: DeviceSessionScope & {
    installationId: string;
    /** Organization the operator said they want to link. */
    expectedAccount?: string | null;
}) => Promise<{
    gitProviderId: string;
    githubId: string;
    accountLogin: string;
}>;
export declare const refreshGithubUserToken: (provider: Github, refreshToken: string) => Promise<string>;
/** Current user token, refreshed first when it is about to expire. */
export declare const getGithubUserToken: (provider: Github) => Promise<string>;
/**
 * Fills the display name of the linked account when a row does not have one.
 *
 * Runs from the health check, once per connection: a connection created before
 * the name was stored gets its label without a reauthorization.
 */
export declare const syncGithubOfficialConnection: (provider: Github) => Promise<{
    accountType: string;
    name: string | null;
} | null>;
export {};
