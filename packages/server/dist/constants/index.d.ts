import Docker from "dockerode";
export declare const IS_CLOUD: boolean;
/**
 * Legacy flavour hint. Kept for compatibility during the migration to the
 * capability model (issue #75 §12); it is never the sole basis for unlocking a
 * protected product.
 */
export declare const AETHER_MAILER_FLAVOR: string | undefined;
/**
 * Product the instance was launched as (`self`, `cloud` or `console`).
 *
 * This is the launcher's explicit declaration and takes precedence over the
 * legacy `AETHER_MAILER_FLAVOR` / `IS_CLOUD` hints. It is *not* an authorization: a
 * protected product still fails closed without a signed entitlement. It answers
 * "which surface was started", which is what the console/cloud UI needs even
 * when a persisted instance identity was minted for another product.
 */
export declare const AETHER_MAILER_PRODUCT: string | undefined;
/**
 * Public key Aether Mailer signs cloud/console entitlements with. Only the public half
 * ships here; the signing key is kept offline. Empty by default so a protected
 * product fails closed until a real key is configured.
 */
export declare const AETHER_MAILER_ENTITLEMENT_PUBLIC_KEY: string;
/** Optional path to the entitlement public key, for file-based deployments. */
export declare const AETHER_MAILER_ENTITLEMENT_PUBLIC_KEY_FILE: string | undefined;
/**
 * Development-only escape hatch for protected products (cloud/console).
 *
 * Local development must be able to boot a protected product without a real
 * Aether Mailer-signed entitlement, which is only minted by Aether Mailer's authority. It is
 * never a security downgrade: the check is ignored whenever NODE_ENV=production,
 * so a leaked environment variable can never unlock a protected product on a
 * real host. Opt in explicitly with AETHER_MAILER_ALLOW_UNLICENSED_DEV=1; the dev
 * Compose service sets it automatically.
 */
export declare const allowUnlicensedDevInstance: () => boolean;
/**
 * Image used to run managed Tor Onion Services. Kept in one place so a
 * self-hosted instance runs a documented, replaceable image instead of an
 * implicit `latest` pulled from a hardcoded call site. The image must read a
 * `torrc` from `/etc/tor/torrc` and keep its Tor data directory in
 * `/var/lib/tor`.
 */
export declare const AETHER_MAILER_TOR_IMAGE: string;
export declare const AETHER_MAILER_DOCKER_API_VERSION: string | undefined;
export declare const AETHER_MAILER_DOCKER_HOST: string | undefined;
export declare const AETHER_MAILER_DOCKER_PORT: number | undefined;
export declare const CLEANUP_CRON_JOB = "50 23 * * *";
export declare const OPENAPI_MAX_JSON_BODY_SIZE: number;
export declare const OPENAPI_MAX_UPLOAD_SIZE: number;
export declare const docker: Docker;
export declare const paths: (isServer?: boolean) => {
    BASE_PATH: string;
    MAIN_TRAEFIK_PATH: string;
    DYNAMIC_TRAEFIK_PATH: string;
    LOGS_PATH: string;
    APPLICATIONS_PATH: string;
    COMPOSE_PATH: string;
    SSH_PATH: string;
    CERTIFICATES_PATH: string;
    MONITORING_PATH: string;
    IDENTITY_PATH: string;
    ONION_PATH: string;
    REGISTRY_PATH: string;
    SCHEDULES_PATH: string;
    VOLUME_BACKUPS_PATH: string;
    VOLUME_BACKUP_LOCK_PATH: string;
    PATCH_REPOS_PATH: string;
};
