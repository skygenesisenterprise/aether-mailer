/**
 * Community Console — pure mapping and rule helpers.
 *
 * Everything here is side-effect free and independent of both GitHub's client
 * and the database, so the rules that decide *what needs attention* and *how an
 * event is labelled* can be unit-tested from fixtures. The service that talks to
 * GitHub and Postgres imports these functions instead of re-implementing them.
 */
/* -------------------------------------------------------------------------- */
/* Attention rules                                                            */
/* -------------------------------------------------------------------------- */
/**
 * The reasons a contribution is surfaced in the "needs attention" list.
 *
 * Rules are explicit and additive: an item can be flagged by several at once,
 * and every flag carries the sentence shown to the operator. This replaces a
 * composite score, which would hide *why* something is prioritized.
 */
export const COMMUNITY_ATTENTION_RULES = [
    "awaiting-review",
    "stale",
    "unanswered",
    "unassigned",
];
export const COMMUNITY_ATTENTION_LABELS = {
    "awaiting-review": "Awaiting review",
    stale: "Stale",
    unanswered: "Unanswered",
    unassigned: "Unassigned",
};
export const DEFAULT_ATTENTION_THRESHOLDS = {
    stalePullRequestDays: 7,
    unansweredIssueDays: 3,
    staleIssueDays: 30,
};
const readPositiveInt = (value, fallback) => {
    const parsed = Number.parseInt(value ?? "", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
/** Reads the thresholds from the environment, falling back to the defaults. */
export const resolveAttentionThresholds = (env = process.env) => ({
    stalePullRequestDays: readPositiveInt(env.COMMUNITY_STALE_PR_DAYS, DEFAULT_ATTENTION_THRESHOLDS.stalePullRequestDays),
    unansweredIssueDays: readPositiveInt(env.COMMUNITY_UNANSWERED_ISSUE_DAYS, DEFAULT_ATTENTION_THRESHOLDS.unansweredIssueDays),
    staleIssueDays: readPositiveInt(env.COMMUNITY_STALE_ISSUE_DAYS, DEFAULT_ATTENTION_THRESHOLDS.staleIssueDays),
});
const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from, to) => Math.floor((to.getTime() - from.getTime()) / DAY_MS);
/**
 * Applies every attention rule to one contribution.
 *
 * The output is deterministic for a given `now`, so the same item is flagged the
 * same way during a sync and in the tests.
 */
export const computeContributionAttention = (input, thresholds = DEFAULT_ATTENTION_THRESHOLDS) => {
    const attention = [];
    const reasons = [];
    const lastTouched = input.updatedAt ?? input.openedAt;
    const ageDays = daysBetween(lastTouched, input.now);
    const openedDays = daysBetween(input.openedAt, input.now);
    if (input.kind === "pull-request") {
        if (!input.isDraft) {
            if (input.reviewRequestedCount > 0) {
                attention.push("awaiting-review");
                reasons.push(`A review was requested from ${input.reviewRequestedCount} ${input.reviewRequestedCount === 1 ? "reviewer" : "reviewers"} and the pull request is still open.`);
            }
            if (ageDays >= thresholds.stalePullRequestDays) {
                attention.push("stale");
                reasons.push(`No update for ${ageDays} days (threshold: ${thresholds.stalePullRequestDays}).`);
            }
        }
    }
    else {
        if (input.commentCount === 0 && openedDays >= thresholds.unansweredIssueDays) {
            attention.push("unanswered");
            reasons.push(`No comment since it was opened ${openedDays} days ago (threshold: ${thresholds.unansweredIssueDays}).`);
        }
        if (ageDays >= thresholds.staleIssueDays) {
            attention.push("stale");
            reasons.push(`No update for ${ageDays} days (threshold: ${thresholds.staleIssueDays}).`);
        }
    }
    if (input.assigneeCount === 0) {
        attention.push("unassigned");
        reasons.push("No assignee is set.");
    }
    return { attention, reasons };
};
const payloadOf = (event) => (event.payload ?? {});
const actionOf = (event) => {
    const action = payloadOf(event).action;
    return typeof action === "string" ? action : null;
};
/**
 * Maps a GitHub repository event to the Console's normalized vocabulary.
 *
 * Unmapped events are `other` rather than dropped: the feed shows them as
 * repository activity, which is honest about what happened without pretending to
 * understand it.
 */
export const classifyCommunityEvent = (event) => {
    const type = event.type ?? "";
    const action = actionOf(event);
    const payload = payloadOf(event);
    switch (type) {
        case "IssuesEvent":
            if (action === "closed")
                return "issue-closed";
            if (action === "opened")
                return "issue-opened";
            return "other";
        case "PullRequestEvent":
            if (action === "closed") {
                // GitHub reports a merge as a `closed` action with `merged: true`.
                const merged = payload.pull_request
                    ?.merged;
                return merged ? "pull-request-merged" : "pull-request-closed";
            }
            if (action === "opened")
                return "pull-request-opened";
            return "other";
        case "PullRequestReviewEvent":
            return "pull-request-review";
        case "ReleaseEvent":
            return action === "published" ? "release-published" : "other";
        case "PushEvent":
        case "CreateEvent":
        case "DeleteEvent":
        case "ForkEvent":
        case "WatchEvent":
        case "PublicEvent":
            return "repository-activity";
        default:
            return "other";
    }
};
/** Short human sentence describing an event, used as the feed title. */
export const describeCommunityEvent = (event) => {
    const type = event.type ?? "";
    const payload = payloadOf(event);
    switch (type) {
        case "IssuesEvent": {
            const issue = payload.issue;
            const action = actionOf(event);
            return `${action === "closed" ? "Closed" : "Opened"} issue #${issue?.number ?? "?"} — ${issue?.title ?? "untitled"}`;
        }
        case "PullRequestEvent": {
            const pull = payload.pull_request;
            const action = actionOf(event);
            const verb = action === "opened"
                ? "Opened"
                : pull?.merged
                    ? "Merged"
                    : action === "closed"
                        ? "Closed"
                        : "Updated";
            return `${verb} pull request #${pull?.number ?? "?"} — ${pull?.title ?? "untitled"}`;
        }
        case "PullRequestReviewEvent": {
            const pull = payload.pull_request;
            const state = payload.review?.state ?? "reviewed";
            return `Reviewed pull request #${pull?.number ?? "?"} (${state.toLowerCase()})`;
        }
        case "ReleaseEvent": {
            const release = payload.release;
            return `Published release ${release?.tag_name ?? release?.name ?? ""}`.trim();
        }
        case "PushEvent": {
            const commits = payload.commits;
            const count = Array.isArray(commits) ? commits.length : 0;
            return count > 0
                ? `Pushed ${count} commit${count === 1 ? "" : "s"}`
                : "Pushed to the repository";
        }
        case "ForkEvent":
            return "Repository forked";
        case "WatchEvent":
            return "Repository starred";
        case "CreateEvent": {
            const ref = payload.ref;
            const refType = payload.ref_type;
            return ref ? `Created ${refType ?? "reference"} ${ref}` : "Repository activity";
        }
        default:
            return type.replace(/Event$/, "") || "Repository activity";
    }
};
/** Web link carried by an event, when GitHub provides one. */
export const eventUrlOf = (event) => {
    const payload = payloadOf(event);
    const type = event.type ?? "";
    if (type === "IssuesEvent") {
        return payload.issue?.html_url ?? null;
    }
    if (type === "PullRequestEvent" || type === "PullRequestReviewEvent") {
        return payload.pull_request?.html_url ?? null;
    }
    if (type === "ReleaseEvent") {
        return payload.release?.html_url ?? null;
    }
    return null;
};
/** Actor of an event, when GitHub provides one. */
export const eventActorOf = (event) => {
    // Prefer the actor of the sub-resource (issue / PR author) when available,
    // because that is who the reader cares about, not the event emitter.
    const payload = payloadOf(event);
    const author = payload.issue?.user?.login ??
        payload.pull_request?.user?.login ??
        event.actor?.login ??
        null;
    return {
        login: author,
        avatarUrl: event.actor?.avatar_url ?? null,
    };
};
const toDate = (value) => {
    if (!value)
        return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};
export const mapGithubRepository = (repository) => {
    const fullName = repository.full_name ?? "";
    const [owner, name] = fullName.split("/");
    if (!owner || !name || !repository.id) {
        return null;
    }
    return {
        owner,
        name,
        fullName,
        description: repository.description ?? null,
        language: repository.language ?? null,
        isArchived: !!repository.archived,
        isPrivate: !!repository.private,
        stars: repository.stargazers_count ?? 0,
        forks: repository.forks_count ?? 0,
        // `open_issues_count` counts issues *and* pull requests; the caller
        // replaces it with the figures it computes, this is only a fallback.
        openIssues: repository.open_issues_count ?? 0,
        defaultBranch: repository.default_branch ?? null,
        webUrl: repository.html_url ?? null,
        topics: Array.isArray(repository.topics) ? repository.topics : [],
        license: repository.license?.spdx_id ?? repository.license?.name ?? null,
        pushedAt: toDate(repository.pushed_at),
    };
};
export const mapGithubIssue = (issue, now, thresholds = DEFAULT_ATTENTION_THRESHOLDS) => {
    if (issue.pull_request) {
        return null;
    }
    const openedAt = toDate(issue.created_at);
    if (!openedAt || !issue.html_url) {
        return null;
    }
    const updatedAtSource = toDate(issue.updated_at);
    const base = {
        kind: "issue",
        number: issue.number,
        title: issue.title,
        author: issue.user?.login ?? null,
        authorAvatarUrl: issue.user?.avatar_url ?? null,
        url: issue.html_url,
        isDraft: false,
        reviewRequestedCount: 0,
        assigneeCount: issue.assignees?.length ?? 0,
        commentCount: issue.comments ?? 0,
        openedAt,
        updatedAtSource,
    };
    return {
        ...base,
        ...computeContributionAttention({
            kind: "issue",
            isDraft: false,
            reviewRequestedCount: 0,
            assigneeCount: base.assigneeCount,
            commentCount: base.commentCount,
            openedAt,
            updatedAt: updatedAtSource,
            now,
        }, thresholds),
    };
};
export const mapGithubPullRequest = (pull, now, thresholds = DEFAULT_ATTENTION_THRESHOLDS) => {
    const openedAt = toDate(pull.created_at);
    if (!openedAt || !pull.html_url) {
        return null;
    }
    const updatedAtSource = toDate(pull.updated_at);
    const isDraft = !!pull.draft;
    const reviewRequestedCount = pull.requested_reviewers?.length ?? 0;
    const assigneeCount = pull.assignees?.length ?? 0;
    const commentCount = (pull.comments ?? 0) + (pull.review_comments ?? 0);
    const base = {
        kind: "pull-request",
        number: pull.number,
        title: pull.title,
        author: pull.user?.login ?? null,
        authorAvatarUrl: pull.user?.avatar_url ?? null,
        url: pull.html_url,
        isDraft,
        reviewRequestedCount,
        assigneeCount,
        commentCount,
        openedAt,
        updatedAtSource,
    };
    return {
        ...base,
        ...computeContributionAttention({
            kind: "pull-request",
            isDraft,
            reviewRequestedCount,
            assigneeCount,
            commentCount,
            openedAt,
            updatedAt: updatedAtSource,
            now,
        }, thresholds),
    };
};
/** Release notes are truncated so a single huge body cannot bloat the table. */
export const RELEASE_BODY_LIMIT = 4000;
export const mapGithubRelease = (release) => {
    if (!release.id || !release.tag_name || !release.html_url) {
        return null;
    }
    const body = release.body ?? null;
    return {
        externalId: String(release.id),
        tagName: release.tag_name,
        name: release.name ?? null,
        isDraft: !!release.draft,
        isPrerelease: !!release.prerelease,
        publishedAt: toDate(release.published_at ?? release.created_at),
        url: release.html_url,
        body: body && body.length > RELEASE_BODY_LIMIT ? body.slice(0, RELEASE_BODY_LIMIT) : body,
        author: release.author?.login ?? null,
    };
};
const hasFile = (file) => !!file?.url;
/**
 * Turns GitHub's community profile into the Console's health flags.
 *
 * Only *presence* is reported. A file may be present and empty, and the page
 * says so: the flags are improvement hints, not a quality certification.
 */
export const summarizeCommunityHealth = (profile) => ({
    healthPercentage: typeof profile?.health_percentage === "number"
        ? profile.health_percentage
        : null,
    hasReadme: hasFile(profile?.files?.readme),
    hasContributing: hasFile(profile?.files?.contributing),
    hasCodeOfConduct: hasFile(profile?.files?.code_of_conduct),
    hasIssueTemplate: hasFile(profile?.files?.issue_template),
    hasPullRequestTemplate: hasFile(profile?.files?.pull_request_template),
    // GitHub does not expose SECURITY.md through the community profile, so this
    // flag is filled from a dedicated contents probe by the service.
    hasSecurityPolicy: false,
    hasLicense: hasFile(profile?.files?.license),
    // Same as above: the docs folder is probed separately.
    hasDocs: false,
});
export const EMPTY_COMMUNITY_HEALTH = {
    healthPercentage: null,
    hasReadme: false,
    hasContributing: false,
    hasCodeOfConduct: false,
    hasIssueTemplate: false,
    hasPullRequestTemplate: false,
    hasSecurityPolicy: false,
    hasLicense: false,
    hasDocs: false,
};
/* -------------------------------------------------------------------------- */
/* Authorization / rate-limit classification                                  */
/* -------------------------------------------------------------------------- */
/**
 * Maps a GitHub failure to the source status the header should show.
 *
 * Kept pure so the classification is unit-tested: GitHub returns 403 for both a
 * rate limit and a missing permission, and the two demand different fixes.
 */
export const classifyGithubFailure = (error) => {
    const status = error?.status;
    const message = error?.message ?? "";
    const response = error
        ?.response;
    const remaining = response?.headers?.["x-ratelimit-remaining"];
    if (status === 401) {
        return "needs-authorization";
    }
    if (status === 403) {
        if (remaining === "0" || /rate limit/i.test(message)) {
            return "rate-limited";
        }
        return "needs-authorization";
    }
    if (status === 404) {
        // A 404 most often means the App is no longer installed on the account.
        return "needs-authorization";
    }
    return "error";
};
/** Actionable message shown next to a failed source; never a raw stack. */
export const describeGithubFailure = (error) => {
    const status = classifyGithubFailure(error);
    const message = error?.message ?? String(error);
    switch (status) {
        case "rate-limited":
            return "GitHub rate limit reached. The next scheduled sync will catch up.";
        case "needs-authorization":
            return "GitHub refused the request. Check that the GitHub App is still installed with access to these repositories.";
        default:
            return `GitHub sync failed: ${message}`.slice(0, 500);
    }
};
