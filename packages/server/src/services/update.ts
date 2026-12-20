import semver from "semver";
import { execAsync } from "../utils/process/execAsync";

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
export const AETHER_MAILER_GITHUB_REPOSITORY = "skygenesisenterprise/aether-mailer";

/**
 * Self-hosted image published by .github/workflows/docker-publish.yml. Releases
 * are consumed from the GitHub Releases API, images from the GitHub Container
 * Registry, so no Docker Hub credential is involved anymore.
 */
export const AETHER_MAILER_IMAGE = `ghcr.io/${AETHER_MAILER_GITHUB_REPOSITORY}`;

/**
 * docker-publish.yml publishes the platform image under a bare `vX.Y.Z` tag;
 * `-mcp`, `-github` and `-templates` belong to the other images of the matrix.
 * The historical `-app` and `-cloud` suffixes are still accepted when reading
 * old releases, but they are always normalised to the bare tag before an image
 * is pulled.
 */
const PLATFORM_RELEASE_REGEX = /^v?(\d+)\.(\d+)\.(\d+)(?:-(?:app|cloud))?$/;

/** Only bare release tags can be pulled from GHCR. Channels stay untouched. */
const IMAGE_TAG_REGEX = /^v\d+\.\d+\.\d+$/;

/** GitHub allows 60 anonymous requests per hour and IP, the dashboard polls this every few minutes. */
const RELEASES_CACHE_TTL_MS = 15 * 60 * 1000;
// The dashboard reads the update status on every page, inside the same tRPC
// batch as the page data. Keep the best-effort GitHub check short so an
// unreachable API delays no page by more than a few seconds.
const RELEASES_REQUEST_TIMEOUT_MS = 3_000;
const RELEASES_URL = `https://api.github.com/repos/${AETHER_MAILER_GITHUB_REPOSITORY}/releases?per_page=100`;

/**
 * Assets an installation needs to be able to run. `docker-publish.yml` copies
 * `install.sh` to `install-aether-mailer.sh` and publishes both; `install.sh` is the
 * canonical one the documentation points to, so it is what we require.
 */
export const REQUIRED_RELEASE_ASSETS = ["install.sh"] as const;

/**
 * Update lifecycle. `release_detected` is the transient state of a newer
 * release whose exploitability is not known yet; it resolves to either
 * `waiting_for_assets` or `ready`.
 */
export type UpdateStatus =
	| "up_to_date"
	| "release_detected"
	| "waiting_for_assets"
	| "ready"
	| "downloading"
	| "installing"
	| "completed"
	| "failed";

/** Statuses that mean a newer version exists. */
export const UPDATE_PENDING_STATUSES: UpdateStatus[] = [
	"release_detected",
	"waiting_for_assets",
	"ready",
	"downloading",
	"installing",
];

/** The only status for which the update can actually be started. */
export const UPDATE_INSTALLABLE_STATUS: UpdateStatus = "ready";

/** Backward-compatible shape consumed by the existing frontend and SDK. */
export interface IUpdateData {
	/** Release tag of the newest platform release, also the container image tag (`v1.2.3`). */
	latestVersion: string | null;
	updateAvailable: boolean;
}

export const DEFAULT_UPDATE_DATA: IUpdateData = {
	latestVersion: null,
	updateAvailable: false,
};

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
export const getAetherMailerImageTag = () => {
	return (
		process.env.RELEASE_TAG?.trim() ||
		process.env.AETHER_MAILER_VERSION?.trim() ||
		"latest"
	);
};

/**
 * Normalize any version-ish string into a clean semver version (`1.0.1`).
 * GitHub tags (`v1.0.1-app`), installer names (`release-v1.0.1`) and bare
 * versions all collapse to the same value. Returns `null` when nothing
 * semver-like can be extracted.
 */
export const normalizeVersion = (version: string): string | null => {
	if (!version) return null;
	// Legacy `-app` / `-cloud` suffixes are artifacts of old release tags,
	// not prerelease identifiers, so drop them before parsing.
	const cleaned = String(version)
		.trim()
		.replace(/-(?:app|cloud)$/i, "");
	const match = cleaned.match(/(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/);
	if (!match) return null;
	const parsed = semver.parse(match[1]);
	return parsed ? parsed.version : null;
};

interface SelfHostedRelease {
	/** Release tag, usable as is as the container image tag. */
	tag: string;
	/** Normalized version for display and comparison (`1.2.3`). */
	normalizedVersion: string;
	version: semver.SemVer;
	releaseUrl: string | null;
	publishedAt: string | null;
	assets: string[];
}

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
export const checkReleaseAssets = (
	assets: (string | { name?: string } | null | undefined)[] | undefined,
): ReleaseAssetCheck => {
	const names = (assets ?? [])
		.map((asset) => (typeof asset === "string" ? asset : asset?.name))
		.filter((name): name is string => !!name);
	const missing = REQUIRED_RELEASE_ASSETS.filter(
		(required) => !names.includes(required),
	);
	return {
		available: missing.length === 0,
		reason: missing.length > 0 ? "missing_assets" : null,
		assets: names,
		missing: [...missing],
	};
};

/**
 * The core status rule:
 *
 * - no newer release, or an older one -> `up_to_date`
 * - newer release, assets unknown      -> `release_detected`
 * - newer release, assets missing      -> `waiting_for_assets`
 * - newer release, assets present      -> `ready`
 */
export const computeUpdateStatus = ({
	currentVersion,
	latestVersion,
	assetsReady,
}: {
	currentVersion: string;
	latestVersion: string | null;
	assetsReady?: boolean;
}): UpdateStatus => {
	if (!latestVersion) return "up_to_date";
	const current = semver.parse(currentVersion);
	const latest = semver.parse(latestVersion);
	if (!current || !latest || !semver.gt(latest, current)) {
		return "up_to_date";
	}
	if (assetsReady === undefined) return "release_detected";
	return assetsReady ? "ready" : "waiting_for_assets";
};

/**
 * Turns a bare version into the published release tag (`1.2.3` becomes
 * `v1.2.3`, the tag docker-publish.yml pushes). Legacy `v1.2.3-app` tags are
 * normalised to `v1.2.3`. Channels such as `latest`, `canary`, `feature` or a
 * branch name are returned untouched, they are already valid image tags.
 */
export const toReleaseTag = (version: string) => {
	return parsePlatformRelease(version.trim())?.tag ?? version.trim();
};

const parsePlatformRelease = (tag: string): SelfHostedRelease | null => {
	const match = PLATFORM_RELEASE_REGEX.exec(tag.trim());
	if (!match) return null;

	const normalizedVersion = `${match[1]}.${match[2]}.${match[3]}`;
	const version = semver.parse(normalizedVersion);
	if (!version) return null;

	return {
		tag: `v${normalizedVersion}`,
		normalizedVersion,
		version,
		releaseUrl: null,
		publishedAt: null,
		assets: [],
	};
};

const getLatestOf = (releases: SelfHostedRelease[]) =>
	releases.reduce<SelfHostedRelease | null>(
		(latest, release) =>
			!latest || semver.gt(release.version, latest.version) ? release : latest,
		null,
	);

interface GitHubReleasePayload {
	draft?: boolean;
	prerelease?: boolean;
	tag_name?: string;
	html_url?: string;
	published_at?: string;
	assets?: { name?: string }[];
}

interface ReleasesCache {
	fetchedAt: number;
	releases: SelfHostedRelease[];
}

let releasesCache: ReleasesCache | undefined;
let releasesInFlight: Promise<SelfHostedRelease[]> | undefined;

const parseReleasesPayload = (
	payload: GitHubReleasePayload[],
): SelfHostedRelease[] =>
	payload
		.filter((release) => !release?.draft && !release?.prerelease)
		.map((release) => {
			const parsed = parsePlatformRelease(String(release?.tag_name));
			if (!parsed) return null;
			return {
				...parsed,
				releaseUrl: release.html_url ?? null,
				publishedAt: release.published_at ?? null,
				assets: (release.assets ?? [])
					.map((asset) => asset?.name)
					.filter((name): name is string => !!name),
			};
		})
		.filter((release): release is SelfHostedRelease => release !== null);

const fetchSelfHostedReleases = async (): Promise<SelfHostedRelease[]> => {
	const now = Date.now();
	if (releasesCache && now - releasesCache.fetchedAt < RELEASES_CACHE_TTL_MS) {
		return releasesCache.releases;
	}

	// Coalesce concurrent callers so a burst of dashboard renders cannot fan out
	// into several GitHub requests.
	if (releasesInFlight) {
		return releasesInFlight;
	}

	const request = (async () => {
		const response = await fetch(RELEASES_URL, {
			method: "GET",
			headers: {
				Accept: "application/vnd.github+json",
				"X-GitHub-Api-Version": "2022-11-28",
				"User-Agent": "aether-mailer",
				// A token is optional, it only raises the rate limit from 60 to 5000
				// requests per hour.
				...(process.env.GITHUB_TOKEN
					? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
					: {}),
			},
			signal: AbortSignal.timeout(RELEASES_REQUEST_TIMEOUT_MS),
		});

		if (!response.ok) {
			throw new Error(`GitHub Releases answered with ${response.status}`);
		}

		const payload = (await response.json()) as GitHubReleasePayload[];
		if (!Array.isArray(payload)) {
			throw new Error("Unexpected GitHub Releases payload");
		}

		const parsed = parseReleasesPayload(payload);
		releasesCache = { fetchedAt: Date.now(), releases: parsed };
		return parsed;
	})();

	releasesInFlight = request;
	try {
		return await request;
	} finally {
		releasesInFlight = undefined;
	}
};

/**
 * Returns the highest published self-hosted release, or `null` when none is
 * reachable. On failure it keeps serving the last known releases so a GitHub
 * outage never makes an up-to-date install look obsolete.
 */
let lastReleasesWarningAt = 0;
const RELEASES_WARNING_THROTTLE_MS = 60 * 60 * 1000;

const getLatestSelfHostedRelease =
	async (): Promise<SelfHostedRelease | null> => {
		try {
			return getLatestOf(await fetchSelfHostedReleases());
		} catch (error) {
			// The update check is best-effort: an unreachable or rate-limited GitHub
			// must never spam the logs. Warn at most once an hour, debug otherwise.
			const now = Date.now();
			const detail = error instanceof Error ? error.message : String(error);
			if (now - lastReleasesWarningAt > RELEASES_WARNING_THROTTLE_MS) {
				lastReleasesWarningAt = now;
				console.warn(
					`Could not fetch releases from GitHub (${detail}). Check outbound network/DNS if this persists; using cached releases.`,
				);
			} else {
				console.debug(`Could not fetch releases from GitHub (${detail}).`);
			}
			return getLatestOf(releasesCache?.releases ?? []);
		}
	};

/** Test/maintenance helper: forget the cached releases. */
export const invalidateUpdateCache = () => {
	releasesCache = undefined;
};

/**
 * Full update status. This is what the API exposes and the frontend renders:
 * version, availability, release metadata and the derived status.
 */
export const getUpdateStatus = async (
	currentVersion: string,
	channel: string = getAetherMailerImageTag(),
): Promise<IUpdateStatusData> => {
	const checkedAt = new Date().toISOString();
	const normalizedCurrent = normalizeVersion(currentVersion) ?? currentVersion;

	const base: IUpdateStatusData = {
		currentVersion: normalizedCurrent,
		latestVersion: null,
		latestNormalizedVersion: null,
		updateAvailable: false,
		status: "up_to_date",
		assetsReady: false,
		missingAssets: [],
		releaseUrl: null,
		publishedAt: null,
		checkedAt,
	};

	// `canary` and `feature` installations change too often to be updated from a
	// dashboard, and docker-publish.yml does not publish those tags: they update
	// themselves.
	if (["canary", "feature"].includes(channel)) {
		return base;
	}

	const current = semver.parse(normalizedCurrent);
	if (!current) {
		return base;
	}

	const latestRelease = await getLatestSelfHostedRelease();
	if (!latestRelease) {
		return base;
	}

	const assetCheck = checkReleaseAssets(latestRelease.assets);
	const status = computeUpdateStatus({
		currentVersion: current.version,
		latestVersion: latestRelease.version.version,
		assetsReady: assetCheck.available,
	});

	return {
		currentVersion: current.version,
		latestVersion: latestRelease.tag,
		latestNormalizedVersion: latestRelease.normalizedVersion,
		updateAvailable: status !== "up_to_date",
		status,
		assetsReady: assetCheck.available,
		missingAssets: assetCheck.missing,
		releaseUrl: latestRelease.releaseUrl,
		publishedAt: latestRelease.publishedAt,
		checkedAt,
	};
};

/**
 * Backward-compatible view of {@link getUpdateStatus}. Existing consumers
 * (SDK, desktop, layout badge) keep working unchanged.
 */
export const getUpdateData = async (
	currentVersion: string,
	channel: string = getAetherMailerImageTag(),
): Promise<IUpdateData> => {
	const status = await getUpdateStatus(currentVersion, channel);
	return {
		latestVersion: status.latestVersion,
		updateAvailable: status.updateAvailable,
	};
};

/** Whether an update may actually be installed right now. */
export const isUpdateInstallable = (status: IUpdateStatusData) =>
	status.status === UPDATE_INSTALLABLE_STATUS;

/**
 * Applies a release to the Swarm services created by install.sh. Both roles must
 * move together: `aether-mailer-api` owns migrations, credentials and workers while
 * `aether-mailer` is the client, so updating only one of them leaves a mixed stack.
 * The image is pulled first: a registry failure must leave the running version
 * untouched.
 */
export const updateAetherMailerServices = async (rawTag: string): Promise<void> => {
	const tag = toReleaseTag(rawTag);
	if (!IMAGE_TAG_REGEX.test(tag)) {
		throw new Error(`Refusing to update to an invalid image tag: ${tag}`);
	}

	const image = `${AETHER_MAILER_IMAGE}:${tag}`;
	await execAsync(`docker pull ${image}`);

	const services: string[] = [];
	for (const name of ["aether-mailer-api", "aether-mailer"]) {
		try {
			await execAsync(`docker service inspect ${name}`);
			services.push(name);
		} catch {
			// Compose install or role not created yet: skip this service.
		}
	}

	if (services.length === 0) {
		throw new Error(
			"No Aether Mailer Swarm services found. Use install.sh update or make update for this installation.",
		);
	}

	for (const service of services) {
		await execAsync(
			`docker service update --force --image ${image} --env-add RELEASE_TAG=${tag} ${service}`,
		);
	}
};
