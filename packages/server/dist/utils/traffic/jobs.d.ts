/**
 * Scheduled Traffic Manager jobs.
 *
 * Two jobs, both idempotent:
 *
 * - **collection** reads whatever the reverse proxy appended since the last run
 *   (the cursor is stored on each source, so a missed run is caught up rather
 *   than lost) and folds it into the aggregates;
 * - **retention** drops the aggregates older than the configured windows.
 *
 * They are registered from the server bootstrap next to the other cron jobs, and
 * the dashboard can trigger the collection manually ("Collect now") through the
 * same service — a manual run and a scheduled run never conflict, because both
 * respect the same cursor and write inside a transaction.
 */
export declare const TRAFFIC_COLLECTOR_JOB_NAME = "traffic-traefik-collector";
export declare const TRAFFIC_RETENTION_JOB_NAME = "traffic-retention";
export interface TrafficJobsOptions {
    /** Overrides `TRAFFIC_COLLECTOR_CRON`. */
    collectorCron?: string;
    /** Overrides `TRAFFIC_RETENTION_CRON`. */
    retentionCron?: string;
    /** Skip the retention job (used by tests and the manual run). */
    scheduleRetention?: boolean;
}
export interface TrafficJobsStatus {
    collector: {
        enabled: boolean;
        cronExpression: string;
    };
    retention: {
        enabled: boolean;
        cronExpression: string;
    };
}
export declare const getTrafficCollectorCron: () => string;
export declare const getTrafficRetentionCron: () => string;
/** Register (or replace) the scheduled jobs. Returns the effective schedule. */
export declare const startTrafficCollector: (options?: TrafficJobsOptions) => Promise<TrafficJobsStatus>;
export declare const stopTrafficCollector: () => void;
export declare const getTrafficCollectorStatus: () => TrafficJobsStatus;
