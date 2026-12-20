import { reconcileCertificates } from "../../services/native-acme.js";
import { CLEANUP_CRON_JOB } from "../../constants/index.js";
import { member } from "../../db/schema/index.js";
import { findDestinationById } from "../../services/destination.js";
import { getAllServers } from "../../services/server.js";
import { getWebServerSettings } from "../../services/web-server-settings.js";
import { eq } from "drizzle-orm";
import { scheduleJob } from "node-schedule";
import { db } from "../../db/index.js";
import { startLogCleanup } from "../access-log/handler.js";
import { cleanupAll } from "../docker/utils.js";
import { sendDockerCleanupNotifications } from "../notifications/docker-cleanup.js";
import { execAsync, execAsyncRemote } from "../process/execAsync.js";
import { redactRcloneCredentials } from "./redact.js";
import { getS3Credentials, normalizeS3Path, scheduleBackup } from "./utils.js";
export const initCronJobs = async (options) => {
    const scheduleJobs = options?.scheduleJobs ?? true;
    console.log("Setting up cron jobs....");
    const webServerSettings = await getWebServerSettings();
    if (scheduleJobs) {
        scheduleJob("native-acme", "* * * * *", () => reconcileCertificates().catch(() => console.error("Native ACME reconciliation failed")));
        const admin = await db.query.member.findFirst({
            where: eq(member.role, "owner"),
            with: {
                user: true,
            },
        });
        if (!admin) {
            return;
        }
        if (webServerSettings?.enableDockerCleanup) {
            try {
                scheduleJob("docker-cleanup", CLEANUP_CRON_JOB, async () => {
                    console.log(`Docker Cleanup ${new Date().toLocaleString()}]  Running docker cleanup`);
                    await cleanupAll();
                    await sendDockerCleanupNotifications(admin.user.id);
                });
            }
            catch (error) {
                console.error("[Backup] Docker Cleanup Error", error);
            }
        }
        const servers = await getAllServers();
        for (const server of servers) {
            const { serverId, enableDockerCleanup, name } = server;
            if (enableDockerCleanup) {
                try {
                    scheduleJob(serverId, CLEANUP_CRON_JOB, async () => {
                        console.log(`SERVER-BACKUP[${new Date().toLocaleString()}] Running Cleanup ${name}`);
                        await cleanupAll(serverId);
                        await sendDockerCleanupNotifications(admin.user.id, `Docker cleanup for Server ${name} (${serverId})`);
                    });
                }
                catch (error) {
                    console.error(`[Backup] ${error}`);
                }
            }
        }
        const backups = await db.query.backups.findMany({
            with: {
                destination: true,
                postgres: true,
                mariadb: true,
                mysql: true,
                mongo: true,
                libsql: true,
                user: true,
                compose: true,
            },
        });
        for (const backup of backups) {
            try {
                if (backup.enabled) {
                    scheduleBackup(backup);
                    console.log(`[Backup] ${backup.databaseType} Enabled with cron: [${backup.schedule}]`);
                }
            }
            catch (error) {
                console.error(`[Backup] ${backup.databaseType} Error`, error);
            }
        }
    }
    if (webServerSettings?.logCleanupCron) {
        try {
            console.log("Starting log requests cleanup", webServerSettings.logCleanupCron);
            await startLogCleanup(webServerSettings.logCleanupCron);
        }
        catch (error) {
            console.error("[Backup] Log Cleanup Error", error);
        }
    }
};
const getServiceAppName = (backup) => {
    if (backup.compose?.appName) {
        return backup.serviceName
            ? `${backup.compose.appName}_${backup.serviceName}`
            : backup.compose.appName;
    }
    const serviceAppName = backup.postgres?.appName ||
        backup.mysql?.appName ||
        backup.mariadb?.appName ||
        backup.mongo?.appName ||
        backup.libsql?.appName;
    return serviceAppName || backup.appName;
};
export const keepLatestNBackups = async (backup, serverId) => {
    // 0 also immediately returns which is good as the empty "keep latest" field in the UI
    // is saved as 0 in the database
    if (!backup.keepLatestCount)
        return;
    try {
        const destination = await findDestinationById(backup.destinationId);
        const rcloneFlags = getS3Credentials(destination);
        const appName = getServiceAppName(backup);
        const backupFilesPath = `:s3:${destination.bucket}/${appName}/${normalizeS3Path(backup.prefix)}`;
        // --include "*.bson.gz" or "*.sql.gz" or "*.zip" ensures nothing else other than the aether-mailer backup files are touched by rclone
        const rcloneList = `rclone lsf ${rcloneFlags.join(" ")} --include "*${backup.databaseType === "web-server" ? ".zip" : ".{sql.gz,bson.gz}"}" ${backupFilesPath}`;
        // when we pipe the above command with this one, we only get the list of files we want to delete
        const sortAndPickUnwantedBackups = `sort -r | tail -n +$((${backup.keepLatestCount}+1)) | xargs -I{}`;
        // this command deletes the files
        // to test the deletion before actually deleting we can add --dry-run before ${backupFilesPath}{}
        const rcloneDelete = `rclone delete ${rcloneFlags.join(" ")} ${backupFilesPath}{}`;
        const rcloneCommand = `${rcloneList} | ${sortAndPickUnwantedBackups} ${rcloneDelete}`;
        if (serverId) {
            await execAsyncRemote(serverId, rcloneCommand);
        }
        else {
            await execAsync(rcloneCommand);
        }
    }
    catch (error) {
        console.error(redactRcloneCredentials(String(error)));
    }
};
