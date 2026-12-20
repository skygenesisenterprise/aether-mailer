export type TemplateProps = {
    projectName: string;
    applicationName: string;
    volumeName: string;
    serviceType: "application" | "postgres" | "mysql" | "mongodb" | "mariadb" | "redis" | "compose" | "libsql" | "game-server";
    type: "error" | "success";
    errorMessage?: string;
    backupSize?: string;
    date: string;
};
export declare const VolumeBackupEmail: ({ projectName, applicationName, volumeName, serviceType, type, errorMessage, backupSize, date, }: TemplateProps) => import("react/jsx-runtime").JSX.Element;
export default VolumeBackupEmail;
