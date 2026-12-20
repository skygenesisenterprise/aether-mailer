import { createDeploymentBackup, updateDeploymentStatus, } from "../../services/deployment.js";
import { findDestinationById } from "../../services/destination.js";
import { findEnvironmentById } from "../../services/environment.js";
import { findProjectById } from "../../services/project.js";
import { sendDatabaseBackupNotifications } from "../notifications/database-backup.js";
import { execAsync, execAsyncRemote } from "../process/execAsync.js";
import { redactBackupError } from "./redact.js";
import { getBackupCommand, getBackupTimestamp, getS3Credentials, normalizeS3Path, } from "./utils.js";
export const runMariadbBackup = async (mariadb, backup) => {
    const { environmentId, name, appName } = mariadb;
    const environment = await findEnvironmentById(environmentId);
    const project = await findProjectById(environment.projectId);
    const { prefix } = backup;
    const destination = await findDestinationById(backup.destinationId);
    const backupFileName = `${getBackupTimestamp()}.sql.gz`;
    const bucketDestination = `${appName}/${normalizeS3Path(prefix)}${backupFileName}`;
    const deployment = await createDeploymentBackup({
        backupId: backup.backupId,
        title: "MariaDB Backup",
        description: "MariaDB Backup",
    });
    try {
        const rcloneFlags = getS3Credentials(destination);
        const rcloneDestination = `:s3:${destination.bucket}/${bucketDestination}`;
        const backupCommand = getBackupCommand(backup, rcloneFlags, rcloneDestination, deployment.logPath);
        if (mariadb.serverId) {
            await execAsyncRemote(mariadb.serverId, backupCommand);
        }
        else {
            await execAsync(backupCommand, {
                shell: "/bin/bash",
            });
        }
        await sendDatabaseBackupNotifications({
            applicationName: name,
            projectName: project.name,
            databaseType: "mariadb",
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
            databaseType: "mariadb",
            type: "error",
            errorMessage: redactBackupError(error, destination),
            organizationId: project.organizationId,
            databaseName: backup.database,
        });
        await updateDeploymentStatus(deployment.deploymentId, "error");
        throw error;
    }
};
