/**
 * Aether Mailer update detection and availability.
 *
 * A GitHub release is *not* automatically an installable update: a release can
 * exist while the artifacts the installer needs are still being published. This
 * module separates the three concepts the rest of the app cares about:
 *
 * - the running version and the latest published version,
 * - whether the latest release is actually exploitable (its assets exist),
 * - and the resulting update status.
 *
 * The backend is the single source of truth: the frontend never talks to GitHub
 * directly, it reads the status computed here.
 */
/** Repository publishing the Aether Mailer releases. */
export declare const AETHER_MAILER_GITHUB_REPOSITORY = "skygenesisenterprise/aether-mailer";
/**
 * Self-hosted image published by .github/workflows/docker-publish.yml. Releases
 * are consumed from the GitHub Releases API, images from the GitHub Container
 * Registry, so no Docker Hub credential is involved anymore.
 */
export declare const AETHER_MAILER_IMAGE = "ghcr.io/skygenesisenterprise/aether-mailer";
/**
 * Assets an installation needs to be able to run. `docker-publish.yml` copies
 * `install.sh` to `install-aether-mailer.sh` and publishes both; `install.sh` is the
 * canonical one the documentation points to, so it is what we require.
 */
export declare const REQUIRED_RELEASE_ASSETS: readonly ["install.sh"];
/**
 * Update lifecycle. `release_detected` is the transient state of a newer
 * release whose exploitability is not known yet; it resolves to either
 * `waiting_for_assets` or `ready`.
 */
export type UpdateStatus = "up_to_date" | "release_detected" | "waiting_for_assets" | "ready" | "downloading" | "installing" | "completed" | "failed";
/** Statuses that mean a newer version exists. */
export declare const UPDATE_PENDING_STATUSES: UpdateStatus[];
/** The only status for which the update can actually be started. */
export declare const UPDATE_INSTALLABLE_STATUS: UpdateStatus;
/** Backward-compatible shape consumed by the existing frontend and SDK. */
export interface IUpdateData {
    /** Release tag of the newest platform release, also the container image tag (`v1.2.3`). */
    latestVersion: string | null;
    updateAvailable: boolean;
}
export declare const DEFAULT_UPDATE_DATA: IUpdateData;
/** Rich status returned by the update API. */
export interface IUpdateStatusData extends IUpdateData {
    /** Running version, normalized (`1.0.1`). */
    currentVersion: string;
    /** Latest version, normalized (`1.0.1`), when one is published. */
    latestNormalizedVersion: string | null;
    status: UpdateStatus;
    /** Whether the latest release has every asset an installation needs. */
    assetsReady: boolean;
    /** Assets that were expected but missing from the release. */
    missingAssets: string[];
    /** Human-readable GitHub release URL. */
    releaseUrl: string | null;
    publishedAt: string | null;
    checkedAt: string;
}
/**
 * Returns the tag the running image was deployed with. The Swarm installer sets
 * `RELEASE_TAG`; the Compose stack sets `AETHER_MAILER_VERSION`. `latest` is the
 * fallback for local builds.
 */
export declare const getAetherMailerImageTag: () => string;
/**
 * Normalize any version-ish string into a clean semver version (`1.0.1`).
 * GitHub tags (`v1.0.1-app`), installer names (`release-v1.0.1`) and bare
 * versions all collapse to the same value. Returns `null` when nothing
 * semver-like can be extracted.
 */
export declare const normalizeVersion: (version: string) => string | null;
export interface ReleaseAssetCheck {
    available: boolean;
    reason: "missing_assets" | null;
    assets: string[];
    missing: string[];
}
/**
 * Whether a release carries every asset an installation needs. This is the
 * check that distinguishes "a tag exists" from "an update can be installed".
 */
export declare const checkReleaseAssets: (assets: (string | {
    name?: string;
} | null | undefined)[] | undefined) => ReleaseAssetCheck;
/**
 * The core status rule:
 *
 * - no newer release, or an older one -> `up_to_date`
 * - newer release, assets unknown      -> `release_detected`
 * - newer release, assets missing      -> `waiting_for_assets`
 * - newer release, assets present      -> `ready`
 */
export declare const computeUpdateStatus: ({ currentVersion, latestVersion, assetsReady, }: {
    currentVersion: string;
    latestVersion: string | null;
    assetsReady?: boolean;
}) => UpdateStatus;
/**
 * Turns a bare version into the published release tag (`1.2.3` becomes
 * `v1.2.3`, the tag docker-publish.yml pushes). Legacy `v1.2.3-app` tags are
 * normalised to `v1.2.3`. Channels such as `latest`, `canary`, `feature` or a
 * branch name are returned untouched, they are already valid image tags.
 */
export declare const toReleaseTag: (version: string) => string;
/** Test/maintenance helper: forget the cached releases. */
export declare const invalidateUpdateCache: () => void;
/**
 * Full update status. This is what the API exposes and the frontend renders:
 * version, availability, release metadata and the derived status.
 */
export declare const getUpdateStatus: (currentVersion: string, channel?: string) => Promise<IUpdateStatusData>;
/**
 * Backward-compatible view of {@link getUpdateStatus}. Existing consumers
 * (SDK, desktop, layout badge) keep working unchanged.
 */
export declare const getUpdateData: (currentVersion: string, channel?: string) => Promise<IUpdateData>;
/** Whether an update may actually be installed right now. */
export declare const isUpdateInstallable: (status: IUpdateStatusData) => boolean;
/**
 * Applies a release to the Swarm services created by install.sh. Both roles must
 * move together: `aether-mailer-api` owns migrations, credentials and workers while
 * `aether-mailer` is the client, so updating only one of them leaves a mixed stack.
 * The image is pulled first: a registry failure must leave the running version
 * untouched.
 */
export declare const updateAetherMailerServices: (rawTag: string) => Promise<void>;
