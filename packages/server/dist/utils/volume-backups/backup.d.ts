import type { findVolumeBackupById } from "../../services/volume-backups.js";
interface RestartSafeBackupCommandOptions {
    stopCommand: string;
    backupCommand: string;
    startCommand: string;
    uploadCommand: string;
}
export declare const createRestartSafeBackupCommand: ({ stopCommand, backupCommand, startCommand, uploadCommand, }: RestartSafeBackupCommandOptions) => string;
export declare const getVolumeServiceAppName: (volumeBackup: Awaited<ReturnType<typeof findVolumeBackupById>>) => string;
export declare const backupVolume: (volumeBackup: Awaited<ReturnType<typeof findVolumeBackupById>>) => Promise<string | undefined>;
export {};
