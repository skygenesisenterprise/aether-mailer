/**
 * Community Console service.
 *
 * The Console never calls GitHub from the browser: every read goes through this
 * service, which owns the credentials and the persisted cache. GitHub is the
 * source of truth; the tables here are a bounded projection of it, refreshed by
 * {@link syncCommunitySource}. A read therefore never depends on GitHub being
 * reachable, and a sync failure degrades the "freshness" indicator instead of
 * the page.
 *
 * Volumetry is bounded on purpose:
 * - one HTTP round trip per repository for metadata, plus a capped page of open
 *   issues, open pull requests, releases and events;
 * - the community-health profile comes from a single `/community/profile` call
 *   rather than one probe per file;
 * - events are pruned to the retention window (`COMMUNITY_EVENT_RETENTION_DAYS`,
 *   90 days by default — GitHub itself only serves 90 days of events).
 */
export type CommunityErrorCode = "SOURCE_NOT_FOUND" | "SOURCE_INVALID" | "SOURCE_EXISTS" | "REPOSITORY_NOT_FOUND" | "REPOSITORY_INVALID" | "REPOSITORY_EXISTS" | "PROVIDER_UNSUPPORTED" | "GITHUB_UNAUTHORIZED" | "RATE_LIMITED";
export declare class CommunityServiceError extends Error {
    readonly code: CommunityErrorCode;
    constructor(code: CommunityErrorCode, message: string);
}
export declare const COMMUNITY_RANGE_PRESETS: readonly ["24h", "7d", "30d", "90d", "custom"];
export type CommunityRangePreset = (typeof COMMUNITY_RANGE_PRESETS)[number];
export interface CommunityRangeInput {
    preset?: CommunityRangePreset;
    from?: string;
    to?: string;
}
/** Resolves a preset (or an explicit window) into a validated `[from, to]`. */
export declare const resolveCommunityRange: (input: CommunityRangeInput, now?: Date) => {
    from: Date;
    to: Date;
};
export declare const getCommunityEventRetentionDays: () => number;
/** Per-run budget so a large account cannot exhaust the API rate limit. */
export declare const getCommunitySyncBudget: () => {
    repositories: number;
    issues: number;
    pulls: number;
    releases: number;
    events: number;
};
export interface CommunitySourceView {
    id: string;
    gitProviderId: string;
    providerName: string;
    owner: string;
    enabled: boolean;
    status: string;
    lastSyncedAt: string | null;
    lastSuccessfulSyncAt: string | null;
    lastError: string | null;
    repositoryCount: number;
}
export declare const listCommunitySources: (organizationId: string) => Promise<CommunitySourceView[]>;
export declare const createCommunitySource: (input: {
    organizationId: string;
    gitProviderId: string;
    owner: string;
}) => Promise<{
    createdAt: Date;
    enabled: boolean;
    gitProviderId: string;
    id: string;
    lastApiCalls: number;
    lastError: string | null;
    lastErrorAt: Date | null;
    lastSuccessfulSyncAt: Date | null;
    lastSyncedAt: Date | null;
    organizationId: string;
    owner: string;
    status: "connected" | "error" | "needs-authorization" | "rate-limited" | "syncing";
    updatedAt: Date;
}>;
export declare const updateCommunitySource: (input: {
    organizationId: string;
    sourceId: string;
    enabled?: boolean;
}) => Promise<{
    id: string;
    organizationId: string;
    gitProviderId: string;
    owner: string;
    enabled: boolean;
    status: "connected" | "error" | "needs-authorization" | "rate-limited" | "syncing";
    lastSyncedAt: Date | null;
    lastSuccessfulSyncAt: Date | null;
    lastError: string | null;
    lastErrorAt: Date | null;
    lastApiCalls: number;
    createdAt: Date;
    updatedAt: Date;
} | undefined>;
export declare const removeCommunitySource: (organizationId: string, sourceId: string) => Promise<{
    deleted: boolean;
}>;
export declare const trackCommunityRepository: (input: {
    organizationId: string;
    sourceId: string;
    fullName: string;
}) => Promise<{
    createdAt: Date;
    defaultBranch: string | null;
    description: string | null;
    forks: number;
    fullName: string;
    health: import("../db/index.js").CommunityHealthProfile | null;
    id: string;
    isArchived: boolean;
    isPrivate: boolean;
    language: string | null;
    lastReleaseAt: Date | null;
    lastReleaseTag: string | null;
    license: string | null;
    name: string;
    openIssues: number;
    openPullRequests: number;
    owner: string;
    pushedAt: Date | null;
    sourceId: string;
    stars: number;
    syncedAt: Date | null;
    topics: string[];
    updatedAt: Date;
    webUrl: string | null;
}>;
export declare const untrackCommunityRepository: (organizationId: string, repositoryId: string) => Promise<{
    deleted: boolean;
}>;
/** Repositories GitHub reports as reachable by the connection's installation. */
export declare const listGithubInstallationRepositories: (organizationId: string, sourceId: string) => Promise<{
    fullName: string;
    description: string | null;
}[]>;
export interface CommunitySyncReport {
    sourceId: string;
    status: "connected" | "error" | "rate-limited" | "needs-authorization";
    repositories: number;
    contributions: number;
    releases: number;
    events: number;
    apiCalls: number;
    error: string | null;
    startedAt: string;
    finishedAt: string;
}
export declare const syncCommunitySource: (input: {
    organizationId: string;
    sourceId: string;
    /** When set, only this tracked repository is refreshed. */
    repositoryId?: string;
}) => Promise<CommunitySyncReport>;
/** Syncs every enabled source of an organization (used by the scheduler). */
export declare const syncOrganizationCommunity: (organizationId?: string) => Promise<CommunitySyncReport[]>;
export interface CommunityOverview {
    repositories: number;
    openIssues: number;
    openPullRequests: number;
    awaitingReview: number;
    unansweredIssues: number;
    unassigned: number;
    contributionsInPeriod: number;
    mergedPullRequests: number;
    activeContributors: number;
    releasesInPeriod: number;
    lastSyncedAt: string | null;
    sourceStatuses: {
        status: string;
        count: number;
    }[];
    /** Historical comparisons are not stored yet; the UI must not invent them. */
    comparisonAvailable: false;
}
export declare const getCommunityOverview: (input: {
    organizationId: string;
    range?: {
        from: Date;
        to: Date;
    };
}) => Promise<CommunityOverview>;
export interface CommunityRepositoryView {
    id: string;
    sourceId: string;
    owner: string;
    name: string;
    fullName: string;
    description: string | null;
    language: string | null;
    isArchived: boolean;
    isPrivate: boolean;
    stars: number;
    forks: number;
    openIssues: number;
    openPullRequests: number;
    defaultBranch: string | null;
    webUrl: string | null;
    topics: string[];
    license: string | null;
    pushedAt: string | null;
    lastReleaseTag: string | null;
    lastReleaseAt: string | null;
    health: CommunityHealthProfileView | null;
    syncedAt: string | null;
}
export interface CommunityHealthProfileView {
    healthPercentage: number | null;
    hasReadme: boolean;
    hasContributing: boolean;
    hasCodeOfConduct: boolean;
    hasIssueTemplate: boolean;
    hasPullRequestTemplate: boolean;
    hasSecurityPolicy: boolean;
    hasLicense: boolean;
    hasDocs: boolean;
}
export declare const listCommunityRepositories: (input: {
    organizationId: string;
    sourceId?: string;
    search?: string;
}) => Promise<CommunityRepositoryView[]>;
export interface CommunityAttentionItem {
    id: string;
    repositoryFullName: string;
    repositoryUrl: string | null;
    kind: string;
    number: number;
    title: string;
    author: string | null;
    url: string;
    isDraft: boolean;
    openedAt: string;
    updatedAtSource: string | null;
    attention: string[];
    reasons: string[];
}
export declare const listCommunityAttention: (input: {
    organizationId: string;
    repositoryIds?: string[];
    limit?: number;
}) => Promise<CommunityAttentionItem[]>;
export interface CommunityActivityItem {
    id: string;
    repositoryId: string;
    repositoryFullName: string;
    type: string;
    sourceType: string;
    actor: string | null;
    actorAvatarUrl: string | null;
    title: string;
    url: string | null;
    occurredAt: string;
}
export declare const listCommunityActivity: (input: {
    organizationId: string;
    range?: {
        from: Date;
        to: Date;
    };
    repositoryIds?: string[];
    types?: string[];
    limit?: number;
    offset?: number;
}) => Promise<{
    items: CommunityActivityItem[];
    total: number;
}>;
export interface CommunityReleaseView {
    id: string;
    repositoryFullName: string;
    repositoryUrl: string | null;
    tagName: string;
    name: string | null;
    isDraft: boolean;
    isPrerelease: boolean;
    publishedAt: string | null;
    url: string;
    body: string | null;
    author: string | null;
}
export declare const listCommunityReleases: (input: {
    organizationId: string;
    repositoryIds?: string[];
    limit?: number;
}) => Promise<CommunityReleaseView[]>;
/**
 * Ecosystem-health hints: which contribution resources each tracked repository
 * has. Reported as presence only, deliberately without a quality verdict.
 */
export declare const getCommunityHealthReport: (input: {
    organizationId: string;
    repositoryIds?: string[];
}) => Promise<{
    checkedRepositories: number;
    items: {
        repositoryId: string;
        repositoryFullName: string;
        webUrl: string | null;
        healthPercentage: number | null;
        missing: string[];
        checkedAt: string | null;
    }[];
}>;
