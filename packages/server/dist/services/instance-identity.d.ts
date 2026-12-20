import { type EntitlementPayload, type IdentityDiagnostic, type InstanceIdentity, type AetherMailerCapability, type AetherMailerProduct } from "../utils/pki/types.js";
/**
 * Runtime installation identity (issue #75 §1, §5, §6).
 *
 * Assembles the locally stored identity, the verified Aether Mailer entitlement and
 * the centralized capability evaluation into one `Installation` object. Both the
 * runtime and the UI query capabilities through `installation.hasCapability`,
 * so product authorization has a single source of truth.
 */
export interface Installation {
    /** Effective product, derived from the identity and entitlement. */
    product: AetherMailerProduct;
    /** Legacy flavour hint (AETHER_MAILER_FLAVOR / IS_CLOUD), never authoritative. */
    productHint: AetherMailerProduct;
    /** Effective capabilities after evaluation. */
    capabilities: AetherMailerCapability[];
    /** Product capabilities that were not authorized. */
    missingCapabilities: AetherMailerCapability[];
    identity: InstanceIdentity | null;
    /** Verified entitlement, if one was present and valid. */
    entitlement: EntitlementPayload | null;
    diagnostics: IdentityDiagnostic[];
    identityDir: string;
    hasCapability: (capability: string) => boolean;
}
/** Resolves the entitlement public key from config, file or nothing. */
export declare const getEntitlementPublicKey: () => string;
export interface GetInstallationOptions {
    identityDir?: string;
    now?: Date;
    /** Overrides the configured entitlement public key (tests, tooling). */
    entitlementPublicKey?: string;
    /**
     * Overrides the development-only bypass (tests, tooling). Defaults to
     * `allowUnlicensedDevInstance()`, which is false in production.
     */
    allowUnlicensed?: boolean;
}
/**
 * Product this instance was launched as (`self`, `cloud` or `console`).
 *
 * Resolved from the launcher (`AETHER_MAILER_PRODUCT`, then `AETHER_MAILER_FLAVOR`, then
 * `IS_CLOUD`) and used for display decisions such as the UI surface and the
 * product name. It is deliberately distinct from `getInstallation().product`,
 * which is authoritative for *authorization* but can differ: the persisted
 * instance identity is reused while coherent, even when the instance is started
 * under another product.
 */
export declare const getConfiguredProduct: () => AetherMailerProduct;
/**
 * True only for a managed Cloud deployment.
 *
 * `IS_CLOUD` is also true for the Console, but the Console is the operator
 * surface and deliberately keeps the self-hosted feature set (web-server
 * monitoring, docker disk usage, ...). Use this predicate instead of a bare
 * `IS_CLOUD` whenever a behaviour must stay Cloud-only.
 */
export declare const isManagedCloud: () => boolean;
/**
 * Whether scheduling (backups, volume backups, cron jobs, docker cleanup) is
 * delegated to the external BullMQ-backed jobs service.
 *
 * Cloud and Console always have one. Self-hosted uses it when `JOBS_URL` is
 * set (the Docker Compose stack ships a `schedules` service); without it,
 * self-hosted keeps scheduling in-process via node-schedule.
 */
export declare const isExternalJobsEnabled: () => boolean;
/**
 * Builds the installation view. Never throws: invalid identity or entitlement
 * material is reported as diagnostics so the caller can show a precise message.
 */
export declare const getInstallation: (options?: GetInstallationOptions) => Installation;
export interface InstallationValidation {
    /** False when any diagnostic is an error. */
    healthy: boolean;
    product: AetherMailerProduct;
    diagnostics: IdentityDiagnostic[];
}
/**
 * Startup verification (issue #75 §6): identity exists, certificate and trust
 * chain are valid, the certificate has not expired, the product is valid and the
 * required capabilities are authorized. Returns diagnostics instead of failing
 * opaquely.
 */
export declare const validateInstallation: (options?: GetInstallationOptions) => InstallationValidation;
export interface InitializeInstallationOptions {
    identityDir?: string;
    product?: AetherMailerProduct;
    instanceId?: string;
    subjectAltNames?: string[];
    /** Aether Mailer-signed entitlement required for cloud/console. */
    entitlementToken?: string;
    /** Overrides the configured entitlement public key (tests, tooling). */
    entitlementPublicKey?: string;
    now?: Date;
    force?: boolean;
}
/**
 * Bootstraps the installation identity from the installer.
 *
 * Self-hosted (`self`) generates a local trust anchor and works offline. Cloud
 * and Console fail closed without a signed entitlement: the installer flag alone
 * is not an authorization.
 */
export declare const initializeInstallationIdentity: (options?: InitializeInstallationOptions) => InstanceIdentity;
/** Rotates the instance certificate in place, preserving the instance id. */
export declare const rotateInstallationIdentity: (options?: {
    identityDir?: string;
    now?: Date;
}) => InstanceIdentity;
