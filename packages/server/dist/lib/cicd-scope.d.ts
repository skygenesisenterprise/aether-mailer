import { z } from "zod";
/**
 * Operations a CI/CD token may perform against the CI/CD API.
 *
 * Each one maps 1:1 to a procedure of the `cicd` router, so a token can be
 * narrowed down to exactly what a workflow needs (for example a read-only token
 * for a repository that only reports deployment status).
 */
export declare const CICD_ACTIONS: readonly ["resolve", "deploy", "status", "logs", "cancel", "redeploy"];
export type CicdAction = (typeof CICD_ACTIONS)[number];
export declare const cicdActionSchema: z.ZodEnum<{
    cancel: "cancel";
    deploy: "deploy";
    logs: "logs";
    redeploy: "redeploy";
    resolve: "resolve";
    status: "status";
}>;
/**
 * Actions granted when a token's metadata does not list any.
 *
 * Deliberately minimal: a hand-written (or migrated) token without an explicit
 * action list gets what a deploy workflow needs and nothing else, so the
 * dangerous operations stay opt-in.
 */
export declare const CICD_DEFAULT_ACTIONS: CicdAction[];
export declare const cicdProviders: readonly ["github", "gitlab", "bitbucket", "gitea", "generic"];
export type CicdProvider = (typeof cicdProviders)[number];
/**
 * What a CI/CD token is allowed to touch.
 *
 * Stored as JSON inside the API key's `metadata` column (the `apikey` table has
 * no organization/project foreign key, so this blob is the single source of
 * truth for a token's scope — the same reason `parseApiKeyOrganizationId` owns
 * the organization). A missing or empty list means "every environment" /
 * "every application" of the project; the project itself is always required.
 */
export interface CicdTokenScope {
    projectId: string;
    environmentIds?: string[];
    applicationIds?: string[];
    actions?: CicdAction[];
    /** Restricts the token to one CI provider. */
    provider?: CicdProvider;
    /** Restricts the token to one repository, `owner/name`. */
    repository?: string;
}
/**
 * Reads the CI/CD scope out of an API key's `metadata` column.
 *
 * Returns `undefined` for missing, unparsable or incomplete metadata: a token
 * without a scope is a regular personal API key and must never be accepted by
 * the CI/CD API, which is why callers treat `undefined` as "not a CI/CD token".
 */
export declare function parseCicdTokenScope(metadata: string | null | undefined): CicdTokenScope | undefined;
/**
 * Builds the `metadata` blob for a CI/CD token.
 *
 * `organizationId` sits next to the scope because `validateRequest` reads it to
 * build the synthetic session every `x-api-key` request runs with.
 */
export declare function buildCicdApiKeyMetadata(input: {
    organizationId: string;
    scope: CicdTokenScope;
}): string;
/**
 * Actions actually granted by a scope, filling in the defaults.
 */
export declare function resolveCicdActions(scope: CicdTokenScope): CicdAction[];
/**
 * `true` when the scope grants `action`.
 */
export declare function cicdScopeAllows(scope: CicdTokenScope, action: CicdAction): boolean;
/**
 * Throws unless `scope` covers `target` for `action`.
 *
 * Returns the error message instead of throwing so callers can decide between a
 * `FORBIDDEN` (the token is not allowed here) and a `NOT_FOUND` (the target does
 * not exist for this token), which keeps a token from being used to probe the
 * existence of resources outside its project.
 */
export declare function checkCicdTarget(scope: CicdTokenScope, action: CicdAction, target: {
    projectId: string;
    environmentId?: string | null;
    applicationId?: string | null;
    provider?: string | null;
    repository?: string | null;
}): string | undefined;
/**
 * Same as {@link checkCicdTarget} but throws a `FORBIDDEN` tRPC error.
 *
 * Used by the CI/CD router; the pure {@link checkCicdTarget} stays testable
 * without a tRPC context.
 */
export declare function assertCicdTarget(scope: CicdTokenScope, action: CicdAction, target: Parameters<typeof checkCicdTarget>[2]): void;
