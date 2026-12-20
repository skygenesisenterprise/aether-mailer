/**
 * Scheduled Community refresh.
 *
 * Community data changes slowly compared to infrastructure, so a single
 * periodic sync is enough: it keeps the cache fresh without hammering the GitHub
 * API. The same service backs the manual "Sync now" action, and both are
 * idempotent (the sync re-reads and re-writes the projection), so a manual run
 * and a scheduled run can never produce a divergent state.
 */
export declare const COMMUNITY_SYNC_JOB_NAME = "community-sync";
export declare const getCommunitySyncCron: () => string;
export interface CommunityJobsStatus {
    sync: {
        enabled: boolean;
        cronExpression: string;
    };
}
export declare const startCommunitySync: (options?: {
    cron?: string;
}) => Promise<CommunityJobsStatus>;
export declare const stopCommunitySync: () => void;
export declare const getCommunitySyncStatus: () => CommunityJobsStatus;
