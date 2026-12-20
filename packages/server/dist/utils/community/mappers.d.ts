/**
 * Community Console — pure mapping and rule helpers.
 *
 * Everything here is side-effect free and independent of both GitHub's client
 * and the database, so the rules that decide *what needs attention* and *how an
 * event is labelled* can be unit-tested from fixtures. The service that talks to
 * GitHub and Postgres imports these functions instead of re-implementing them.
 */
import type { CommunityContributionKind, CommunityEventType, CommunityHealthProfile } from "../../db/schema/index.js";
/**
 * The reasons a contribution is surfaced in the "needs attention" list.
 *
 * Rules are explicit and additive: an item can be flagged by several at once,
 * and every flag carries the sentence shown to the operator. This replaces a
 * composite score, which would hide *why* something is prioritized.
 */
export declare const COMMUNITY_ATTENTION_RULES: readonly ["awaiting-review", "stale", "unanswered", "unassigned"];
export type CommunityAttentionRule = (typeof COMMUNITY_ATTENTION_RULES)[number];
export declare const COMMUNITY_ATTENTION_LABELS: Record<CommunityAttentionRule, string>;
export interface CommunityAttentionThresholds {
    /** Days without an update before an open pull request is considered stale. */
    stalePullRequestDays: number;
    /** Days without a comment before an open issue is considered unanswered. */
    unansweredIssueDays: number;
    /** Days without an update before an open issue is considered stale. */
    staleIssueDays: number;
}
export declare const DEFAULT_ATTENTION_THRESHOLDS: CommunityAttentionThresholds;
/** Reads the thresholds from the environment, falling back to the defaults. */
export declare const resolveAttentionThresholds: (env?: NodeJS.ProcessEnv) => CommunityAttentionThresholds;
export interface AttentionInput {
    kind: CommunityContributionKind;
    /** Drafts are work in progress and are never prioritized. */
    isDraft: boolean;
    /** Number of requested reviewers (pull requests only). */
    reviewRequestedCount: number;
    assigneeCount: number;
    commentCount: number;
    openedAt: Date;
    /** Last update on GitHub; falls back to `openedAt` when absent. */
    updatedAt: Date | null;
    /** Reference instant, injectable so the rules are testable. */
    now: Date;
}
export interface AttentionResult {
    attention: CommunityAttentionRule[];
    reasons: string[];
}
/**
 * Applies every attention rule to one contribution.
 *
 * The output is deterministic for a given `now`, so the same item is flagged the
 * same way during a sync and in the tests.
 */
export declare const computeContributionAttention: (input: AttentionInput, thresholds?: CommunityAttentionThresholds) => AttentionResult;
export interface GithubEventLike {
    type?: string | null;
    /** Octokit payloads are per-event unions; they are read structurally. */
    payload?: unknown;
    actor?: {
        login?: string | null;
        avatar_url?: string | null;
    } | null;
}
/**
 * Maps a GitHub repository event to the Console's normalized vocabulary.
 *
 * Unmapped events are `other` rather than dropped: the feed shows them as
 * repository activity, which is honest about what happened without pretending to
 * understand it.
 */
export declare const classifyCommunityEvent: (event: GithubEventLike) => CommunityEventType;
/** Short human sentence describing an event, used as the feed title. */
export declare const describeCommunityEvent: (event: GithubEventLike) => string;
/** Web link carried by an event, when GitHub provides one. */
export declare const eventUrlOf: (event: GithubEventLike) => string | null;
/** Actor of an event, when GitHub provides one. */
export declare const eventActorOf: (event: GithubEventLike) => {
    login: string | null;
    avatarUrl: string | null;
};
export interface GithubRepositoryLike {
    id?: number;
    name?: string;
    full_name?: string;
    owner?: {
        login?: string;
    } | null;
    description?: string | null;
    language?: string | null;
    archived?: boolean;
    private?: boolean;
    stargazers_count?: number;
    forks_count?: number;
    open_issues_count?: number;
    default_branch?: string | null;
    html_url?: string | null;
    topics?: string[] | null;
    license?: {
        spdx_id?: string | null;
        name?: string | null;
    } | null;
    pushed_at?: string | null;
}
export interface MappedRepository {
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
    defaultBranch: string | null;
    webUrl: string | null;
    topics: string[];
    license: string | null;
    pushedAt: Date | null;
}
export declare const mapGithubRepository: (repository: GithubRepositoryLike) => MappedRepository | null;
export interface GithubIssueLike {
    number: number;
    title: string;
    state?: string;
    user?: {
        login?: string;
        avatar_url?: string;
    } | null;
    html_url?: string;
    comments?: number;
    assignees?: unknown[] | null;
    created_at?: string | null;
    updated_at?: string | null;
    /** Present only on pull requests returned by the issues endpoint. */
    pull_request?: unknown;
}
export interface GithubPullLike {
    number: number;
    title: string;
    state?: string;
    draft?: boolean;
    user?: {
        login?: string;
        avatar_url?: string;
    } | null;
    html_url?: string;
    comments?: number;
    review_comments?: number;
    assignees?: unknown[] | null;
    requested_reviewers?: unknown[] | null;
    created_at?: string | null;
    updated_at?: string | null;
}
export interface MappedContribution {
    kind: CommunityContributionKind;
    number: number;
    title: string;
    author: string | null;
    authorAvatarUrl: string | null;
    url: string;
    isDraft: boolean;
    reviewRequestedCount: number;
    assigneeCount: number;
    commentCount: number;
    openedAt: Date;
    updatedAtSource: Date | null;
}
export declare const mapGithubIssue: (issue: GithubIssueLike, now: Date, thresholds?: CommunityAttentionThresholds) => (MappedContribution & AttentionResult) | null;
export declare const mapGithubPullRequest: (pull: GithubPullLike, now: Date, thresholds?: CommunityAttentionThresholds) => (MappedContribution & AttentionResult) | null;
export interface GithubReleaseLike {
    id?: number;
    tag_name?: string;
    name?: string | null;
    draft?: boolean;
    prerelease?: boolean;
    published_at?: string | null;
    created_at?: string | null;
    html_url?: string | null;
    body?: string | null;
    author?: {
        login?: string;
    } | null;
}
export interface MappedRelease {
    externalId: string;
    tagName: string;
    name: string | null;
    isDraft: boolean;
    isPrerelease: boolean;
    publishedAt: Date | null;
    url: string;
    body: string | null;
    author: string | null;
}
/** Release notes are truncated so a single huge body cannot bloat the table. */
export declare const RELEASE_BODY_LIMIT = 4000;
export declare const mapGithubRelease: (release: GithubReleaseLike) => MappedRelease | null;
export interface GithubCommunityProfileLike {
    health_percentage?: number | null;
    files?: {
        code_of_conduct?: {
            url?: string | null;
        } | null;
        contributing?: {
            url?: string | null;
        } | null;
        issue_template?: {
            url?: string | null;
        } | null;
        pull_request_template?: {
            url?: string | null;
        } | null;
        readme?: {
            url?: string | null;
        } | null;
        license?: {
            url?: string | null;
        } | null;
    } | null;
}
/**
 * Turns GitHub's community profile into the Console's health flags.
 *
 * Only *presence* is reported. A file may be present and empty, and the page
 * says so: the flags are improvement hints, not a quality certification.
 */
export declare const summarizeCommunityHealth: (profile: GithubCommunityProfileLike | null) => CommunityHealthProfile;
export declare const EMPTY_COMMUNITY_HEALTH: CommunityHealthProfile;
/**
 * Maps a GitHub failure to the source status the header should show.
 *
 * Kept pure so the classification is unit-tested: GitHub returns 403 for both a
 * rate limit and a missing permission, and the two demand different fixes.
 */
export declare const classifyGithubFailure: (error: unknown) => "rate-limited" | "needs-authorization" | "error";
/** Actionable message shown next to a failed source; never a raw stack. */
export declare const describeGithubFailure: (error: unknown) => string;
