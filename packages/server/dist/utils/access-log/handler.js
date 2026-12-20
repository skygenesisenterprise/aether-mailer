import fs from "node:fs";
import path from "node:path";
import { paths } from "../../constants/index.js";
import { getWebServerSettings, updateWebServerSettings, } from "../../services/web-server-settings.js";
import { scheduledJobs, scheduleJob } from "node-schedule";
import { execAsync } from "../process/execAsync.js";
const LOG_CLEANUP_JOB_NAME = "access-log-cleanup";
export const startLogCleanup = async (cronExpression = "0 0 * * *") => {
    try {
        const existingJob = scheduledJobs[LOG_CLEANUP_JOB_NAME];
        if (existingJob) {
            existingJob.cancel();
        }
        scheduleJob(LOG_CLEANUP_JOB_NAME, cronExpression, async () => {
            try {
                const { DYNAMIC_TRAEFIK_PATH } = paths();
                const accessLogPath = path.join(DYNAMIC_TRAEFIK_PATH, "access.log");
                if (!fs.existsSync(accessLogPath)) {
                    console.error("Access log file does not exist");
                    return;
                }
                await execAsync(`tail -n 1000 ${accessLogPath} > ${accessLogPath}.tmp && mv ${accessLogPath}.tmp ${accessLogPath}`);
                // Traefik can run as a standalone container ("aether-mailer-traefik") or a
                // swarm service task ("aether-mailer-traefik.1.<task-id>"), so resolve the
                // running container id dynamically instead of assuming the name.
                const { stdout: containerId } = await execAsync('docker ps -q --filter "name=aether-mailer-traefik" --filter "status=running" | head -n 1');
                const traefikContainerId = containerId.trim();
                if (!traefikContainerId) {
                    console.error("Traefik container not found, skipping log reopen");
                    return;
                }
                await execAsync(`docker exec ${traefikContainerId} kill -USR1 1`);
            }
            catch (error) {
                console.error("Error during log cleanup:", error);
            }
        });
        await updateWebServerSettings({
            logCleanupCron: cronExpression,
        });
        return true;
    }
    catch (error) {
        console.error("Error starting log cleanup:", error);
        return false;
    }
};
export const stopLogCleanup = async () => {
    try {
        const existingJob = scheduledJobs[LOG_CLEANUP_JOB_NAME];
        if (existingJob) {
            existingJob.cancel();
        }
        // Update database
        await updateWebServerSettings({
            logCleanupCron: null,
        });
        return true;
    }
    catch (error) {
        console.error("Error stopping log cleanup:", error);
        return false;
    }
};
export const getLogCleanupStatus = async () => {
    const settings = await getWebServerSettings();
    const cronExpression = settings?.logCleanupCron ?? null;
    return {
        enabled: cronExpression !== null,
        cronExpression,
    };
};
