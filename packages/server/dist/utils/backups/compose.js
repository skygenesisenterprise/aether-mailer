import { createDeploymentBackup, updateDeploymentStatus, } from "../../services/deployment.js";
import { findDestinationById } from "../../services/destination.js";
import { findEnvironmentById } from "../../services/environment.js";
import { findProjectById } from "../../services/project.js";
import { sendDatabaseBackupNotifications } from "../notifications/database-backup.js";
import { execAsync, execAsyncRemote } from "../process/execAsync.js";
import { redactBackupError } from "./redact.js";
import { getBackupCommand, getBackupTimestamp, getS3Credentials, normalizeS3Path, } from "./utils.js";
export const runComposeBackup = async (compose, backup) => {
    const { environmentId, name, appName } = compose;
    const environment = await findEnvironmentById(environmentId);
    const project = await findProjectById(environment.projectId);
    const { prefix, databaseType, serviceName } = backup;
    const destination = await findDestinationById(backup.destinationId);
    const backupFileName = `${getBackupTimestamp()}.${databaseType === "mongo" ? "bson" : "sql"}.gz`;
    const s3AppName = serviceName ? `${appName}_${serviceName}` : appName;
    const bucketDestination = `${s3AppName}/${normalizeS3Path(prefix)}${backupFileName}`;
    const deployment = await createDeploymentBackup({
        backupId: backup.backupId,
        title: "Compose Backup",
        description: "Compose Backup",
    });
    try {
        const rcloneFlags = getS3Credentials(destination);
        const rcloneDestination = `:s3:${destination.bucket}/${bucketDestination}`;
        const backupCommand = getBackupCommand(backup, rcloneFlags, rcloneDestination, deployment.logPath);
        if (compose.serverId) {
            await execAsyncRemote(compose.serverId, backupCommand);
        }
        else {
            await execAsync(backupCommand, {
                shell: "/bin/bash",
            });
        }
        await sendDatabaseBackupNotifications({
            applicationName: name,
            projectName: project.name,
            databaseType: getDatabaseType(databaseType),
            type: "success",
            organizationId: project.organizationId,
            databaseName: backup.database,
        });
        await updateDeploymentStatus(deployment.deploymentId, "done");
    }
    catch (error) {
        console.error(redactBackupError(error, destination));
        await sendDatabaseBackupNotifications({
            applicationName: name,
            projectName: project.name,
            databaseType: getDatabaseType(databaseType),
            type: "error",
            errorMessage: redactBackupError(error, destination),
            organizationId: project.organizationId,
            databaseName: backup.database,
        });
        await updateDeploymentStatus(deployment.deploymentId, "error");
        throw error;
    }
};
const getDatabaseType = (databaseType) => {
    if (databaseType === "mongo") {
        return "mongodb";
    }
    if (databaseType === "postgres") {
        return "postgres";
    }
    if (databaseType === "mariadb") {
        return "mariadb";
    }
    if (databaseType === "mysql") {
        return "mysql";
    }
    return "mongodb";
};
