export declare const sendVolumeBackupNotifications: ({ projectName, applicationName, volumeName, serviceType, type, errorMessage: rawErrorMessage, organizationId, backupSize, }: {
    projectName: string;
    applicationName: string;
    volumeName: string;
    serviceType: "application" | "postgres" | "mysql" | "mongodb" | "mariadb" | "redis" | "compose" | "libsql" | "game-server";
    type: "error" | "success";
    organizationId: string;
    errorMessage?: string;
    backupSize?: string;
}) => Promise<void>;
