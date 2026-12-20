import { existsSync, promises as fsPromises } from "node:fs";
import path from "node:path";
import { IS_CLOUD, paths } from "../constants/index.js";
import { db } from "../db/index.js";
import { applications, compose, deployments, environments, gameServers, projects, } from "../db/schema/index.js";
import { removeDirectoryIfExistsContent } from "../utils/filesystem/directory.js";
import { execAsync, execAsyncRemote, } from "../utils/process/execAsync.js";
import { redactSecrets } from "../utils/security/redact.js";
import { TRPCError } from "@trpc/server";
import { format } from "date-fns";
import { and, asc, desc, eq, ilike, inArray, isNotNull, or, sql, } from "drizzle-orm";
import { findApplicationById, updateApplicationStatus, } from "./application.js";
import { findBackupById } from "./backup.js";
import { findComposeById, updateCompose } from "./compose.js";
import { publishOperationalEvent, resolveOperationalEvent, } from "./operational-event.js";
import { findPreviewDeploymentById, updatePreviewDeployment, } from "./preview-deployment.js";
import { removeRollbackById } from "./rollbacks.js";
import { findScheduleById } from "./schedule.js";
import { findServerById } from "./server.js";
import { findVolumeBackupById } from "./volume-backups.js";
export async function resolveServicePath(orgId, data) {
    try {
        const applicationId = data?.applicationId;
        const composeId = data?.composeId;
        if (applicationId) {
            const app = await findApplicationById(applicationId);
            if (app.environment.project.organizationId !== orgId) {
                return { href: null, label: "Application" };
            }
            return {
                href: `/dashboard/project/${app.environment.project.projectId}/environment/${app.environment.environmentId}/services/application/${app.applicationId}`,
                label: "Application",
            };
        }
        if (composeId) {
            const comp = await findComposeById(composeId);
            if (comp.environment.project.organizationId !== orgId) {
                return { href: null, label: "Compose" };
            }
            return {
                href: `/dashboard/project/${comp.environment.project.projectId}/environment/${comp.environment.environmentId}/services/compose/${comp.composeId}`,
                label: "Compose",
            };
        }
    }
    catch {
        // not found or unauthorized
    }
    return { href: null, label: "—" };
}
export const findDeploymentById = async (deploymentId) => {
    const deployment = await db.query.deployments.findFirst({
        where: eq(deployments.deploymentId, deploymentId),
        with: {
            application: {
                columns: {
                    applicationId: true,
                    appName: true,
                    name: true,
                    serverId: true,
                },
            },
            compose: {
                columns: { composeId: true, appName: true, name: true, serverId: true },
            },
            schedule: true,
        },
    });
    if (!deployment) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Deployment not found",
        });
    }
    return deployment;
};
export const findDeploymentByApplicationId = async (applicationId) => {
    const deployment = await db.query.deployments.findFirst({
        where: eq(deployments.applicationId, applicationId),
    });
    if (!deployment) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Deployment not found",
        });
    }
    return deployment;
};
/**
 * Last `tail` lines of a deployment's build log.
 *
 * Shared by the dashboard (`deployment.readLogs`) and the CI/CD API so both show
 * the same output for the same deployment, including for remote build servers
 * where the log only exists on that machine.
 */
export const readDeploymentLogs = async (deployment, tail) => {
    if (!deployment.logPath) {
        return "";
    }
    const command = `tail -n ${tail} "${deployment.logPath}" 2>/dev/null || echo ""`;
    // The log file is created on the build server when one is set (see
    // `createDeployment`: `buildServerId || serverId`), so it must be read from
    // that same machine first. Reading the runtime server instead returns an
    // empty log for every deployment built on a remote build server.
    const serverId = deployment.buildServerId ||
        deployment.serverId ||
        deployment.schedule?.serverId ||
        deployment.application?.serverId ||
        deployment.compose?.serverId;
    if (serverId) {
        const { stdout } = await execAsyncRemote(serverId, command);
        return redactSecrets(stdout);
    }
    if (IS_CLOUD) {
        return "";
    }
    const { stdout } = await execAsync(command);
    // Build output can contain environment values or clone credentials. The
    // log file stays untouched for operators with disk access, but every API
    // consumer receives a redacted view.
    return redactSecrets(stdout);
};
export const createDeployment = async (deployment) => {
    const application = await findApplicationById(deployment.applicationId);
    await removeLastTenDeployments(deployment.applicationId, "application", application.serverId);
    try {
        const serverId = application.buildServerId || application.serverId;
        const { LOGS_PATH } = paths(!!serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${application.appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(LOGS_PATH, application.appName, fileName);
        if (serverId) {
            const server = await findServerById(serverId);
            const command = `
				mkdir -p ${LOGS_PATH}/${application.appName};
            	echo "Initializing deployment" >> ${logFilePath};
			    echo "Building on ${serverId ? "Build Server" : "Aether Mailer Server"}" >> ${logFilePath};
			`;
            await execAsyncRemote(server.serverId, command);
        }
        else {
            await fsPromises.mkdir(path.join(LOGS_PATH, application.appName), {
                recursive: true,
            });
            await fsPromises.writeFile(logFilePath, "Initializing deployment\n");
        }
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            applicationId: deployment.applicationId,
            title: deployment.title || "Deployment",
            status: "running",
            logPath: logFilePath,
            description: deployment.description || "",
            startedAt: new Date().toISOString(),
            ...(application.serverId && { serverId: application.serverId }),
            ...(application.buildServerId && {
                buildServerId: application.buildServerId,
            }),
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the deployment",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        await db
            .insert(deployments)
            .values({
            applicationId: deployment.applicationId,
            title: deployment.title || "Deployment",
            status: "error",
            logPath: "",
            description: deployment.description || "",
            errorMessage: `An error have occurred: ${error instanceof Error ? error.message : error}`,
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
        })
            .returning();
        await updateApplicationStatus(application.applicationId, "error");
        console.log(error);
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the deployment",
        });
    }
};
export const createDeploymentPreview = async (deployment) => {
    const previewDeployment = await findPreviewDeploymentById(deployment.previewDeploymentId);
    await removeLastTenDeployments(deployment.previewDeploymentId, "previewDeployment", previewDeployment?.application?.serverId);
    try {
        const appName = `${previewDeployment.appName}`;
        const { LOGS_PATH } = paths(!!previewDeployment?.application?.serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(LOGS_PATH, appName, fileName);
        if (previewDeployment?.application?.serverId) {
            const server = await findServerById(previewDeployment?.application?.serverId);
            const command = `
				mkdir -p ${LOGS_PATH}/${appName};
            	echo "Initializing deployment" >> ${logFilePath};
			`;
            await execAsyncRemote(server.serverId, command);
        }
        else {
            await fsPromises.mkdir(path.join(LOGS_PATH, appName), {
                recursive: true,
            });
            await fsPromises.writeFile(logFilePath, "Initializing deployment");
        }
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            title: deployment.title || "Deployment",
            status: "running",
            logPath: logFilePath,
            description: deployment.description || "",
            previewDeploymentId: deployment.previewDeploymentId,
            startedAt: new Date().toISOString(),
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the deployment",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        await db
            .insert(deployments)
            .values({
            previewDeploymentId: deployment.previewDeploymentId,
            title: deployment.title || "Deployment",
            status: "error",
            logPath: "",
            description: deployment.description || "",
            errorMessage: `An error have occurred: ${error instanceof Error ? error.message : error}`,
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
        })
            .returning();
        await updatePreviewDeployment(deployment.previewDeploymentId, {
            previewStatus: "error",
        });
        console.log(error);
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the deployment",
        });
    }
};
export const createDeploymentCompose = async (deployment) => {
    const compose = await findComposeById(deployment.composeId);
    await removeLastTenDeployments(deployment.composeId, "compose", compose.serverId);
    try {
        const { LOGS_PATH } = paths(!!compose.serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${compose.appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(LOGS_PATH, compose.appName, fileName);
        if (compose.serverId) {
            const server = await findServerById(compose.serverId);
            const command = `
mkdir -p ${LOGS_PATH}/${compose.appName};
echo "Initializing deployment\n" >> ${logFilePath};
`;
            await execAsyncRemote(server.serverId, command);
        }
        else {
            await fsPromises.mkdir(path.join(LOGS_PATH, compose.appName), {
                recursive: true,
            });
            await fsPromises.writeFile(logFilePath, "Initializing deployment\n");
        }
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            composeId: deployment.composeId,
            title: deployment.title || "Deployment",
            description: deployment.description || "",
            status: "running",
            logPath: logFilePath,
            startedAt: new Date().toISOString(),
            ...(compose.serverId && { serverId: compose.serverId }),
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the deployment",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        await db
            .insert(deployments)
            .values({
            composeId: deployment.composeId,
            title: deployment.title || "Deployment",
            status: "error",
            logPath: "",
            description: deployment.description || "",
            errorMessage: `An error have occurred: ${error instanceof Error ? error.message : error}`,
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
        })
            .returning();
        await updateCompose(compose.composeId, {
            composeStatus: "error",
        });
        console.log(error);
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the deployment",
        });
    }
};
/**
 * Creates the deployment row and log file for a game server deploy. Kept here
 * next to the other deployment creators so log retention (`removeLastTenDeployments`)
 * and the log path layout stay consistent.
 */
export const createDeploymentGameServer = async (deployment) => {
    const gameServer = await db.query.gameServers.findFirst({
        where: eq(gameServers.gameServerId, deployment.gameServerId),
        columns: { gameServerId: true, appName: true, serverId: true },
    });
    if (!gameServer) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Game server not found",
        });
    }
    await removeLastTenDeployments(deployment.gameServerId, "gameServer", gameServer.serverId);
    try {
        const { LOGS_PATH } = paths(!!gameServer.serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${gameServer.appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(LOGS_PATH, gameServer.appName, fileName);
        if (gameServer.serverId) {
            const command = `
mkdir -p ${LOGS_PATH}/${gameServer.appName};
echo "Initializing game server deployment\n" >> ${logFilePath};
`;
            await execAsyncRemote(gameServer.serverId, command);
        }
        else {
            await fsPromises.mkdir(path.join(LOGS_PATH, gameServer.appName), {
                recursive: true,
            });
            await fsPromises.writeFile(logFilePath, "Initializing game server deployment\n");
        }
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            gameServerId: deployment.gameServerId,
            title: deployment.title || "Deployment",
            description: deployment.description || "",
            status: "running",
            logPath: logFilePath,
            startedAt: new Date().toISOString(),
            ...(gameServer.serverId && { serverId: gameServer.serverId }),
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the deployment",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        await db
            .insert(deployments)
            .values({
            gameServerId: deployment.gameServerId,
            title: deployment.title || "Deployment",
            status: "error",
            logPath: "",
            description: deployment.description || "",
            errorMessage: `An error have occurred: ${error instanceof Error ? error.message : error}`,
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
        })
            .returning();
        console.log(error);
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the deployment",
        });
    }
};
export const createDeploymentBackup = async (deployment) => {
    const backup = await findBackupById(deployment.backupId);
    let serverId;
    if (backup.backupType === "database") {
        serverId =
            backup.postgres?.serverId ||
                backup.mariadb?.serverId ||
                backup.mysql?.serverId ||
                backup.mongo?.serverId;
    }
    else if (backup.backupType === "compose") {
        serverId = backup.compose?.serverId;
    }
    await removeLastTenDeployments(deployment.backupId, "backup", serverId);
    try {
        const { LOGS_PATH } = paths(!!serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${backup.appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(LOGS_PATH, backup.appName, fileName);
        if (serverId) {
            const server = await findServerById(serverId);
            const command = `
mkdir -p ${LOGS_PATH}/${backup.appName};
echo "Initializing backup\n" >> ${logFilePath};
`;
            await execAsyncRemote(server.serverId, command);
        }
        else {
            await fsPromises.mkdir(path.join(LOGS_PATH, backup.appName), {
                recursive: true,
            });
            await fsPromises.writeFile(logFilePath, "Initializing backup\n");
        }
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            backupId: deployment.backupId,
            title: deployment.title || "Backup",
            description: deployment.description || "",
            status: "running",
            logPath: logFilePath,
            startedAt: new Date().toISOString(),
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the backup",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        await db
            .insert(deployments)
            .values({
            backupId: deployment.backupId,
            title: deployment.title || "Backup",
            status: "error",
            logPath: "",
            description: deployment.description || "",
            errorMessage: `An error have occurred: ${error instanceof Error ? error.message : error}`,
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
        })
            .returning();
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the backup",
        });
    }
};
export const createDeploymentSchedule = async (deployment) => {
    const schedule = await findScheduleById(deployment.scheduleId);
    const serverId = schedule.application?.serverId ||
        schedule.compose?.serverId ||
        schedule.server?.serverId;
    await removeLastTenDeployments(deployment.scheduleId, "schedule", serverId);
    await db
        .update(deployments)
        .set({
        status: "error",
        errorMessage: "Superseded by a new run of this schedule.",
        finishedAt: new Date().toISOString(),
    })
        .where(and(eq(deployments.scheduleId, deployment.scheduleId), eq(deployments.status, "running")));
    try {
        const { SCHEDULES_PATH } = paths(!!serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${schedule.appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(SCHEDULES_PATH, schedule.appName, fileName);
        if (serverId) {
            const server = await findServerById(serverId);
            const command = `
				mkdir -p ${SCHEDULES_PATH}/${schedule.appName};
            	echo "Initializing schedule" >> ${logFilePath};
			`;
            await execAsyncRemote(server.serverId, command);
        }
        else {
            await fsPromises.mkdir(path.join(SCHEDULES_PATH, schedule.appName), {
                recursive: true,
            });
            await fsPromises.writeFile(logFilePath, "Initializing schedule\n");
        }
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            scheduleId: deployment.scheduleId,
            title: deployment.title || "Deployment",
            status: "running",
            logPath: logFilePath,
            description: deployment.description || "",
            startedAt: new Date().toISOString(),
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the deployment",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        console.log(error);
        await db
            .insert(deployments)
            .values({
            scheduleId: deployment.scheduleId,
            title: deployment.title || "Deployment",
            status: "error",
            logPath: "",
            description: deployment.description || "",
            errorMessage: `An error have occurred: ${error instanceof Error ? error.message : error}`,
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
        })
            .returning();
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the deployment",
        });
    }
};
export const createDeploymentVolumeBackup = async (deployment) => {
    const volumeBackup = await findVolumeBackupById(deployment.volumeBackupId);
    const serverId = volumeBackup.application?.serverId || volumeBackup.compose?.serverId;
    await removeLastTenDeployments(deployment.volumeBackupId, "volumeBackup", serverId);
    try {
        const { VOLUME_BACKUPS_PATH } = paths(!!serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${volumeBackup.appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(VOLUME_BACKUPS_PATH, volumeBackup.appName, fileName);
        if (serverId) {
            const server = await findServerById(serverId);
            const command = `
				mkdir -p ${VOLUME_BACKUPS_PATH}/${volumeBackup.appName};
            	echo "Initializing volume backup" >> ${logFilePath};
			`;
            await execAsyncRemote(server.serverId, command);
        }
        else {
            await fsPromises.mkdir(path.join(VOLUME_BACKUPS_PATH, volumeBackup.appName), {
                recursive: true,
            });
            await fsPromises.writeFile(logFilePath, "Initializing volume backup\n");
        }
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            volumeBackupId: deployment.volumeBackupId,
            title: deployment.title || "Deployment",
            status: "running",
            logPath: logFilePath,
            description: deployment.description || "",
            startedAt: new Date().toISOString(),
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the deployment",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        console.log(error);
        await db
            .insert(deployments)
            .values({
            volumeBackupId: deployment.volumeBackupId,
            title: deployment.title || "Deployment",
            status: "error",
            logPath: "",
            description: deployment.description || "",
            errorMessage: `An error have occurred: ${error instanceof Error ? error.message : error}`,
            startedAt: new Date().toISOString(),
            finishedAt: new Date().toISOString(),
        })
            .returning();
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the deployment",
        });
    }
};
export const removeDeployment = async (deploymentId) => {
    try {
        const deployment = await db
            .delete(deployments)
            .where(eq(deployments.deploymentId, deploymentId))
            .returning()
            .then((result) => result[0]);
        if (!deployment) {
            return null;
        }
        const logPath = path.join(deployment.logPath);
        if (logPath && logPath !== ".") {
            const command = `rm -f ${logPath};`;
            if (deployment.serverId) {
                await execAsyncRemote(deployment.serverId, command);
            }
            else {
                await execAsync(command);
            }
        }
        return deployment;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Error removing the deployment";
        throw new TRPCError({
            code: "BAD_REQUEST",
            message,
        });
    }
};
export const removeDeploymentsByApplicationId = async (applicationId) => {
    await db
        .delete(deployments)
        .where(eq(deployments.applicationId, applicationId))
        .returning();
};
const getDeploymentsByType = async (id, type) => {
    const deploymentList = await db.query.deployments.findMany({
        where: eq(deployments[`${type}Id`], id),
        orderBy: desc(deployments.createdAt),
        with: {
            rollback: true,
        },
    });
    return deploymentList;
};
export const removeDeployments = async (application) => {
    const { appName, applicationId } = application;
    const { LOGS_PATH } = paths(!!application.serverId);
    const logsPath = path.join(LOGS_PATH, appName);
    if (application.serverId) {
        await execAsyncRemote(application.serverId, `rm -rf ${logsPath}`);
    }
    else {
        await removeDirectoryIfExistsContent(logsPath);
    }
    await removeDeploymentsByApplicationId(applicationId);
};
const removeLastTenDeployments = async (id, type, serverId) => {
    const deploymentList = await getDeploymentsByType(id, type);
    if (deploymentList.length > 10) {
        const deploymentsToDelete = deploymentList.slice(10);
        if (serverId) {
            let command = "";
            for (const oldDeployment of deploymentsToDelete) {
                try {
                    const logPath = path.join(oldDeployment.logPath);
                    if (oldDeployment.rollbackId) {
                        await removeRollbackById(oldDeployment.rollbackId);
                    }
                    if (logPath && logPath !== ".") {
                        command += `rm -rf ${logPath};`;
                    }
                    await removeDeployment(oldDeployment.deploymentId);
                }
                catch (err) {
                    console.error(`Failed to remove deployment ${oldDeployment.deploymentId} during cleanup:`, err);
                }
            }
            if (command) {
                await execAsyncRemote(serverId, command);
            }
        }
        else {
            for (const oldDeployment of deploymentsToDelete) {
                try {
                    if (oldDeployment.rollbackId) {
                        await removeRollbackById(oldDeployment.rollbackId);
                    }
                    const logPath = path.join(oldDeployment.logPath);
                    if (logPath &&
                        logPath !== "." &&
                        existsSync(logPath) &&
                        !oldDeployment.errorMessage) {
                        await fsPromises.unlink(logPath);
                    }
                    await removeDeployment(oldDeployment.deploymentId);
                }
                catch (err) {
                    console.error(`Failed to remove deployment ${oldDeployment.deploymentId} during cleanup:`, err);
                }
            }
        }
    }
};
export const removeDeploymentsByPreviewDeploymentId = async (previewDeployment, serverId) => {
    const { appName } = previewDeployment;
    const { LOGS_PATH } = paths(!!serverId);
    const logsPath = path.join(LOGS_PATH, appName);
    if (serverId) {
        await execAsyncRemote(serverId, `rm -rf ${logsPath}`);
    }
    else {
        await removeDirectoryIfExistsContent(logsPath);
    }
    await db
        .delete(deployments)
        .where(eq(deployments.previewDeploymentId, previewDeployment.previewDeploymentId))
        .returning();
};
export const removeDeploymentsByComposeId = async (compose) => {
    const { appName } = compose;
    const { LOGS_PATH } = paths(!!compose.serverId);
    const logsPath = path.join(LOGS_PATH, appName);
    if (compose.serverId) {
        await execAsyncRemote(compose.serverId, `rm -rf ${logsPath}`);
    }
    else {
        await removeDirectoryIfExistsContent(logsPath);
    }
    await db
        .delete(deployments)
        .where(eq(deployments.composeId, compose.composeId))
        .returning();
};
export const removeDeploymentsByGameServerId = async (gameServer) => {
    const { LOGS_PATH } = paths(!!gameServer.serverId);
    const logsPath = path.join(LOGS_PATH, gameServer.appName);
    if (gameServer.serverId) {
        await execAsyncRemote(gameServer.serverId, `rm -rf ${logsPath}`);
    }
    else {
        await removeDirectoryIfExistsContent(logsPath);
    }
    await db
        .delete(deployments)
        .where(eq(deployments.gameServerId, gameServer.gameServerId))
        .returning();
};
export const findAllDeploymentsByGameServerId = async (gameServerId) => {
    const deploymentsList = await db.query.deployments.findMany({
        where: eq(deployments.gameServerId, gameServerId),
        orderBy: desc(deployments.createdAt),
    });
    return deploymentsList;
};
export const findAllDeploymentsByApplicationId = async (applicationId) => {
    const deploymentsList = await db.query.deployments.findMany({
        where: eq(deployments.applicationId, applicationId),
        orderBy: desc(deployments.createdAt),
    });
    return deploymentsList;
};
export const findAllDeploymentsByComposeId = async (composeId) => {
    const deploymentsList = await db.query.deployments.findMany({
        where: eq(deployments.composeId, composeId),
        orderBy: desc(deployments.createdAt),
    });
    return deploymentsList;
};
const centralizedDeploymentsWith = {
    application: {
        columns: { applicationId: true, name: true, appName: true, icon: true },
        with: {
            environment: {
                columns: { environmentId: true, name: true },
                with: {
                    project: {
                        columns: { projectId: true, name: true },
                    },
                },
            },
            server: {
                columns: { serverId: true, name: true, serverType: true },
            },
            buildServer: {
                columns: { serverId: true, name: true, serverType: true },
            },
        },
    },
    compose: {
        columns: { composeId: true, name: true, appName: true, icon: true },
        with: {
            environment: {
                columns: { environmentId: true, name: true },
                with: {
                    project: {
                        columns: { projectId: true, name: true },
                    },
                },
            },
            server: {
                columns: { serverId: true, name: true, serverType: true },
            },
        },
    },
    server: {
        columns: { serverId: true, name: true, serverType: true },
    },
    buildServer: {
        columns: { serverId: true, name: true, serverType: true },
    },
};
async function getApplicationIdsInOrg(orgId, accessedServices) {
    const rows = await db
        .select({ applicationId: applications.applicationId })
        .from(applications)
        .innerJoin(environments, eq(applications.environmentId, environments.environmentId))
        .innerJoin(projects, eq(environments.projectId, projects.projectId))
        .where(accessedServices !== null
        ? and(eq(projects.organizationId, orgId), inArray(applications.applicationId, accessedServices))
        : eq(projects.organizationId, orgId));
    return rows.map((r) => r.applicationId);
}
async function getComposeIdsInOrg(orgId, accessedServices) {
    const rows = await db
        .select({ composeId: compose.composeId })
        .from(compose)
        .innerJoin(environments, eq(compose.environmentId, environments.environmentId))
        .innerJoin(projects, eq(environments.projectId, projects.projectId))
        .where(accessedServices !== null
        ? and(eq(projects.organizationId, orgId), inArray(compose.composeId, accessedServices))
        : eq(projects.organizationId, orgId));
    return rows.map((r) => r.composeId);
}
/**
 * All deployments for applications and compose in the org.
 * Pass accessedServices for members (only those services), null for owner/admin.
 */
export const findAllDeploymentsCentralized = async (orgId, accessedServices) => {
    if (accessedServices !== null && accessedServices.length === 0) {
        return [];
    }
    const [appIds, compIds] = await Promise.all([
        getApplicationIdsInOrg(orgId, accessedServices),
        getComposeIdsInOrg(orgId, accessedServices),
    ]);
    if (appIds.length === 0 && compIds.length === 0) {
        return [];
    }
    const conditions = [
        ...(appIds.length > 0 ? [inArray(deployments.applicationId, appIds)] : []),
        ...(compIds.length > 0 ? [inArray(deployments.composeId, compIds)] : []),
    ];
    const whereClause = conditions.length === 0
        ? sql `1 = 0`
        : conditions.length === 1
            ? conditions[0]
            : or(...conditions);
    return db.query.deployments.findMany({
        where: whereClause,
        orderBy: desc(deployments.createdAt),
        with: centralizedDeploymentsWith,
    });
};
export const findDeploymentsCentralizedPage = async (orgId, accessedServices, input) => {
    if (accessedServices !== null && accessedServices.length === 0) {
        return {
            items: [],
            total: 0,
            counts: { total: 0, running: 0, done: 0, error: 0, cancelled: 0 },
        };
    }
    const [appIds, compIds] = await Promise.all([
        getApplicationIdsInOrg(orgId, accessedServices),
        getComposeIdsInOrg(orgId, accessedServices),
    ]);
    const conditions = [
        ...(appIds.length > 0 ? [inArray(deployments.applicationId, appIds)] : []),
        ...(compIds.length > 0 ? [inArray(deployments.composeId, compIds)] : []),
    ];
    if (conditions.length === 0) {
        return {
            items: [],
            total: 0,
            counts: { total: 0, running: 0, done: 0, error: 0, cancelled: 0 },
        };
    }
    const scopeWhere = conditions.length === 1 ? conditions[0] : or(...conditions);
    const [statusCounts, matchingAppIds, matchingComposeIds] = await Promise.all([
        db
            .select({
            status: deployments.status,
            count: sql `count(*)::int`,
        })
            .from(deployments)
            .where(scopeWhere)
            .groupBy(deployments.status),
        input.search && appIds.length > 0
            ? db
                .select({ id: applications.applicationId })
                .from(applications)
                .innerJoin(environments, eq(applications.environmentId, environments.environmentId))
                .innerJoin(projects, eq(environments.projectId, projects.projectId))
                .where(and(inArray(applications.applicationId, appIds), or(ilike(applications.name, `%${input.search}%`), ilike(applications.appName, `%${input.search}%`), ilike(environments.name, `%${input.search}%`), ilike(projects.name, `%${input.search}%`))))
            : Promise.resolve([]),
        input.search && compIds.length > 0
            ? db
                .select({ id: compose.composeId })
                .from(compose)
                .innerJoin(environments, eq(compose.environmentId, environments.environmentId))
                .innerJoin(projects, eq(environments.projectId, projects.projectId))
                .where(and(inArray(compose.composeId, compIds), or(ilike(compose.name, `%${input.search}%`), ilike(compose.appName, `%${input.search}%`), ilike(environments.name, `%${input.search}%`), ilike(projects.name, `%${input.search}%`))))
            : Promise.resolve([]),
    ]);
    const counts = {
        total: statusCounts.reduce((total, row) => total + row.count, 0),
        running: statusCounts.find((row) => row.status === "running")?.count ?? 0,
        done: statusCounts.find((row) => row.status === "done")?.count ?? 0,
        error: statusCounts.find((row) => row.status === "error")?.count ?? 0,
        cancelled: statusCounts.find((row) => row.status === "cancelled")?.count ?? 0,
    };
    const filters = [scopeWhere];
    if (input.status)
        filters.push(eq(deployments.status, input.status));
    if (input.type === "application") {
        filters.push(isNotNull(deployments.applicationId));
    }
    else if (input.type === "compose") {
        filters.push(isNotNull(deployments.composeId));
    }
    if (input.search) {
        filters.push(or(ilike(deployments.title, `%${input.search}%`), ilike(deployments.description, `%${input.search}%`), ...(matchingAppIds.length > 0
            ? [
                inArray(deployments.applicationId, matchingAppIds.map((row) => row.id)),
            ]
            : []), ...(matchingComposeIds.length > 0
            ? [
                inArray(deployments.composeId, matchingComposeIds.map((row) => row.id)),
            ]
            : [])));
    }
    const whereClause = and(...filters);
    const [items, countResult] = await Promise.all([
        db.query.deployments.findMany({
            where: whereClause,
            orderBy: input.sortOrder === "oldest"
                ? asc(deployments.createdAt)
                : desc(deployments.createdAt),
            limit: input.limit,
            offset: input.offset,
            with: centralizedDeploymentsWith,
        }),
        db
            .select({ count: sql `count(*)::int` })
            .from(deployments)
            .where(whereClause),
    ]);
    return { items, total: countResult[0]?.count ?? 0, counts };
};
export const findHomeDeploymentsCentralized = async (orgId, accessedServices) => {
    if (accessedServices !== null && accessedServices.length === 0) {
        return { recent: [], failed: [] };
    }
    const [appIds, compIds] = await Promise.all([
        getApplicationIdsInOrg(orgId, accessedServices),
        getComposeIdsInOrg(orgId, accessedServices),
    ]);
    const conditions = [
        ...(appIds.length > 0 ? [inArray(deployments.applicationId, appIds)] : []),
        ...(compIds.length > 0 ? [inArray(deployments.composeId, compIds)] : []),
    ];
    if (conditions.length === 0) {
        return { recent: [], failed: [] };
    }
    const whereClause = conditions.length === 1 ? conditions[0] : or(...conditions);
    const [recent, failed] = await Promise.all([
        db.query.deployments.findMany({
            where: whereClause,
            orderBy: desc(deployments.createdAt),
            limit: 30,
            with: centralizedDeploymentsWith,
        }),
        db.query.deployments.findMany({
            where: and(whereClause, eq(deployments.status, "error")),
            orderBy: desc(deployments.createdAt),
            limit: 5,
            with: centralizedDeploymentsWith,
        }),
    ]);
    return { recent, failed };
};
export const updateDeployment = async (deploymentId, deploymentData) => {
    const application = await db
        .update(deployments)
        .set({
        ...deploymentData,
    })
        .where(eq(deployments.deploymentId, deploymentId))
        .returning();
    return application;
};
export const updateDeploymentStatus = async (deploymentId, deploymentStatus) => {
    const application = await db
        .update(deployments)
        .set({
        status: deploymentStatus,
        finishedAt: deploymentStatus === "done" || deploymentStatus === "error"
            ? new Date().toISOString()
            : null,
    })
        .where(eq(deployments.deploymentId, deploymentId))
        .returning();
    const deployment = await db.query.deployments.findFirst({
        where: eq(deployments.deploymentId, deploymentId),
        with: {
            // Restricted columns: `application` has >100 columns, and drizzle
            // serializes relations through `json_build_array`, which Postgres
            // caps at 100 arguments.
            application: {
                columns: {
                    applicationId: true,
                    name: true,
                    environmentId: true,
                },
                with: {
                    environment: {
                        with: { project: true },
                    },
                },
            },
            compose: {
                columns: {
                    composeId: true,
                    name: true,
                    environmentId: true,
                },
                with: {
                    environment: {
                        with: { project: true },
                    },
                },
            },
            server: true,
        },
    });
    if (deployment) {
        const project = deployment.application?.environment.project ??
            deployment.compose?.environment.project;
        const organizationId = project?.organizationId ?? deployment.server?.organizationId;
        const resourceType = deployment.serverId
            ? "server"
            : deployment.applicationId
                ? "application"
                : deployment.composeId
                    ? "compose"
                    : "deployment";
        const resourceId = deployment.serverId ??
            deployment.applicationId ??
            deployment.composeId ??
            deployment.deploymentId;
        const resourceName = deployment.server?.name ??
            deployment.application?.name ??
            deployment.compose?.name ??
            deployment.title;
        const resourceHref = deployment.serverId
            ? "/dashboard/settings/servers"
            : project && deployment.application
                ? `/dashboard/project/${project.projectId}/environment/${deployment.application.environmentId}/services/application/${deployment.application.applicationId}`
                : project && deployment.compose
                    ? `/dashboard/project/${project.projectId}/environment/${deployment.compose.environmentId}/services/compose/${deployment.compose.composeId}`
                    : "/dashboard/deployments";
        const fingerprint = `deployment-failure:${resourceType}:${resourceId}`;
        if (organizationId && deploymentStatus === "error") {
            await publishOperationalEvent({
                organizationId,
                category: deployment.serverId ? "server" : "deployment",
                severity: "warning",
                title: `${resourceName} deployment failed`,
                message: deployment.errorMessage ||
                    "A deployment failed. Review its details and logs.",
                fingerprint,
                requiresAction: true,
                resourceType,
                resourceId,
                resourceName,
                resourceHref,
            });
        }
        else if (organizationId && deploymentStatus === "done") {
            await resolveOperationalEvent(organizationId, fingerprint);
            await publishOperationalEvent({
                organizationId,
                category: deployment.serverId ? "server" : "deployment",
                severity: "success",
                title: `${resourceName} deployment succeeded`,
                message: "The deployment completed successfully.",
                fingerprint: `deployment-success:${deployment.deploymentId}`,
                resourceType,
                resourceId,
                resourceName,
                resourceHref,
            });
        }
    }
    return application;
};
export const createServerDeployment = async (deployment) => {
    try {
        const { LOGS_PATH } = paths();
        const server = await findServerById(deployment.serverId);
        await removeLastFiveDeployments(deployment.serverId);
        const formattedDateTime = format(new Date(), "yyyy-MM-dd:HH:mm:ss");
        const fileName = `${server.appName}-${formattedDateTime}.log`;
        const logFilePath = path.join(LOGS_PATH, server.appName, fileName);
        await fsPromises.mkdir(path.join(LOGS_PATH, server.appName), {
            recursive: true,
        });
        await fsPromises.writeFile(logFilePath, "Initializing Setup Server");
        const deploymentCreate = await db
            .insert(deployments)
            .values({
            serverId: server.serverId,
            title: deployment.title || "Deployment",
            description: deployment.description || "",
            status: "running",
            logPath: logFilePath,
        })
            .returning();
        if (deploymentCreate.length === 0 || !deploymentCreate[0]) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the deployment",
            });
        }
        return deploymentCreate[0];
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Error creating the deployment";
        throw new TRPCError({
            code: "BAD_REQUEST",
            message,
        });
    }
};
export const removeLastFiveDeployments = async (serverId) => {
    const deploymentList = await db.query.deployments.findMany({
        where: eq(deployments.serverId, serverId),
        orderBy: desc(deployments.createdAt),
    });
    if (deploymentList.length >= 5) {
        const deploymentsToDelete = deploymentList.slice(4);
        for (const oldDeployment of deploymentsToDelete) {
            const logPath = path.join(oldDeployment.logPath);
            if (existsSync(logPath)) {
                await fsPromises.unlink(logPath);
            }
            await removeDeployment(oldDeployment.deploymentId);
        }
    }
};
export const removeDeploymentsByServerId = async (server) => {
    const { LOGS_PATH } = paths();
    const { appName } = server;
    const logsPath = path.join(LOGS_PATH, appName);
    await removeDirectoryIfExistsContent(logsPath);
    await db
        .delete(deployments)
        .where(eq(deployments.serverId, server.serverId))
        .returning();
};
export const findAllDeploymentsByServerId = async (serverId) => {
    const deploymentsList = await db.query.deployments.findMany({
        where: eq(deployments.serverId, serverId),
        orderBy: desc(deployments.createdAt),
    });
    return deploymentsList;
};
export const clearOldDeployments = async (appName, serverId) => {
    const { LOGS_PATH } = paths(!!serverId);
    const folder = path.join(LOGS_PATH, appName);
    const command = `
		rm -rf ${folder};
	`;
    if (serverId) {
        await execAsyncRemote(serverId, command);
    }
    else {
        await execAsync(command);
    }
};
