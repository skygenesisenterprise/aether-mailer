import type { BackupSchedule } from "../../services/backup.js";
export declare const initCronJobs: (options?: {
    scheduleJobs?: boolean;
}) => Promise<void>;
export declare const keepLatestNBackups: (backup: BackupSchedule, serverId?: string | null) => Promise<void>;
