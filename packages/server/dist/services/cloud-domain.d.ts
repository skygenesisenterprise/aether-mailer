import { cloudDomains } from "../db/schema/index.js";
/**
 * Aether Mailer Cloud managed hostnames (issue https://github.com/skygenesisenterprise/aether-mailer/issues/113).
 *
 * Allocation lives in `cloud_domain`, not in `domain`: the ledger must survive
 * application deletion so a released hostname can never be handed to another
 * tenant. The `domain` row remains the routing source of truth (Traefik file
 * provider) and is created from the ledger with `cloudManaged = true`, which
 * keeps the hostname out of the editable custom-domain list.
 */
export declare const CLOUD_DOMAIN_ENV = "AETHER_MAILER_CLOUD_DOMAIN";
export declare const CLOUD_CERT_RESOLVER_ENV = "AETHER_MAILER_CLOUD_CERT_RESOLVER";
export type CloudDomainRow = typeof cloudDomains.$inferSelect;
export interface CloudDomainView {
    cloudDomainId: string | null;
    hostname: string;
    url: string;
    status: CloudDomainRow["status"] | "unavailable";
    port: number | null;
    errorMessage: string | null;
}
export declare const normalizeCloudDomainBase: (value?: string | null) => string | null;
/**
 * Wildcard zone used for generated hostnames, or `null` when the feature is
 * disabled. Managed Cloud defaults to `aether-mailer.app`; setting the env var to an
 * empty value disables allocation, and self-hosted/console never allocate.
 */
export declare const getCloudDomainBase: (env?: Record<string, string | undefined>, managedCloud?: boolean) => string | null;
/** DNS label derived from an application name (`My App!` → `my-app`). */
export declare const toCloudDomainLabel: (appName: string) => string;
/**
 * Deterministic candidate list: the natural label first, then numeric suffixes.
 * The database unique index decides the winner, so two concurrent allocations
 * can iterate the same list without risking a duplicate.
 */
export declare const cloudHostnameCandidates: (appName: string, base: string, limit?: number) => string[];
export declare const cloudDomainUrl: (hostname: string) => string;
export declare const toCloudDomainView: (domain: CloudDomainRow) => CloudDomainView;
export declare const findLiveCloudDomainByApplicationId: (applicationId: string) => Promise<CloudDomainRow | undefined>;
export interface AllocateCloudDomainInput {
    applicationId: string;
    organizationId: string;
    projectId: string;
    environmentId: string;
    appName: string;
    port?: number | null;
    /** Test/tooling override; production uses `getCloudDomainBase()`. */
    base?: string | null;
}
/**
 * Reserves a hostname for an application.
 *
 * Idempotent: an existing live reservation is returned unchanged, which is what
 * keeps the URL stable across redeploys. Uniqueness is enforced by the
 * `cloud_domain_hostname_unique` index through `onConflictDoNothing()`, so two
 * concurrent deploys cannot claim the same name.
 */
export declare const allocateCloudDomain: (input: AllocateCloudDomainInput) => Promise<CloudDomainRow | null>;
/**
 * Creates (or repairs) the routing entry for a reserved hostname and applies it
 * through the Traefik file provider. Failures are recorded on the ledger so the
 * UI can show a recoverable status instead of losing the reservation.
 */
export declare const provisionCloudDomainRouting: (cloudDomainId: string) => Promise<CloudDomainRow>;
export declare const getCloudDomainForApplication: (applicationId: string) => Promise<{
    enabled: boolean;
    domain: CloudDomainView | null;
}>;
export interface EnsureCloudDomainResult {
    enabled: boolean;
    domain: CloudDomainView | null;
    reason?: string;
}
/**
 * Ensures an application has a generated hostname and working routing.
 *
 * Called after a successful deployment. It must never fail the deployment: a
 * provisioning problem is persisted as `error` on the ledger and can be retried
 * from the dashboard.
 */
export declare const ensureCloudDomainForApplication: (applicationId: string) => Promise<EnsureCloudDomainResult>;
/**
 * Releases the live hostname of an application.
 *
 * The ledger row is retained as `released` (anti-reuse tombstone); the routing
 * entry is removed so the name stops serving immediately.
 */
export declare const releaseCloudDomain: (applicationId: string) => Promise<CloudDomainRow | null>;
