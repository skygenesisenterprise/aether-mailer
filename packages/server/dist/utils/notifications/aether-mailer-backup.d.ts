export declare const sendAetherMailerBackupNotifications: ({ type, errorMessage: rawErrorMessage, backupSize, }: {
    type: "error" | "success";
    errorMessage?: string;
    backupSize?: string;
}) => Promise<void>;
