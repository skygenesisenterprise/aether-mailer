import path from "node:path";
import { paths } from "../constants/index.js";
import { db } from "../db/index.js";
import { deployments, network, } from "../db/schema/index.js";
import { removeService } from "../utils/docker/utils.js";
import { removeDirectoryCode, removeMonitoringDirectory, } from "../utils/filesystem/directory.js";
import { execAsync, execAsyncRemote, } from "../utils/process/execAsync.js";
import { pipeBetweenServers } from "../utils/process/remoteStream.js";
import { readConfig, readRemoteConfig, removeTraefikConfig, writeConfig, writeConfigRemote, } from "../utils/traefik/application.js";
import { manageDomain } from "../utils/traefik/domain.js";
import { removeForwardAuthMiddleware } from "../utils/traefik/forward-auth.js";
import { deleteAllMiddlewares, removePathMiddlewares, } from "../utils/traefik/middleware.js";
import { createRedirectMiddleware } from "../utils/traefik/redirect.js";
import { createSecurityMiddleware } from "../utils/traefik/security.js";
import { TRPCError } from "@trpc/server";
import { eq, inArray, sql } from "drizzle-orm";
import { quote } from "shell-quote";
import { deployApplication, findApplicationById, updateApplication, } from "./application.js";
import { deployCompose, findComposeById, removeCompose, startCompose, stopCompose, updateCompose, } from "./compose.js";
import { deployGameServer, findGameServerById, removeGameServer, updateGameServer, } from "./game-server.js";
import { deployLibsql, findLibsqlById, updateLibsqlById } from "./libsql.js";
import { deployMariadb, findMariadbById, updateMariadbById } from "./mariadb.js";
import { deployMongo, findMongoById, updateMongoById } from "./mongo.js";
import { createFileMount } from "./mount.js";
import { deployMySql, findMySqlById, updateMySqlById } from "./mysql.js";
import { deployPostgres, findPostgresById, updatePostgresById, } from "./postgres.js";
import { deployRedis, findRedisById, updateRedisById } from "./redis.js";
import { findServerById } from "./server.js";
const findService = async (serviceType, serviceId) => {
    switch (serviceType) {
        case "application":
            return await findApplicationById(serviceId);
        case "compose":
            return await findComposeById(serviceId);
        case "postgres":
            return await findPostgresById(serviceId);
        case "mysql":
            return await findMySqlById(serviceId);
        case "mariadb":
            return await findMariadbById(serviceId);
        case "mongo":
            return await findMongoById(serviceId);
        case "redis":
            return await findRedisById(serviceId);
        case "libsql":
            return await findLibsqlById(serviceId);
        case "game-server":
            return await findGameServerById(serviceId);
    }
};
const isApplication = (service) => "applicationId" in service;
const isCompose = (service) => "composeId" in service;
const isGameServer = (service) => "gameServerId" in service;
const updateServer = async (serviceType, serviceId, data) => {
    switch (serviceType) {
        case "application":
            return await updateApplication(serviceId, data);
        case "compose":
            return await updateCompose(serviceId, { serverId: data.serverId });
        case "postgres":
            return await updatePostgresById(serviceId, data);
        case "mysql":
            return await updateMySqlById(serviceId, data);
        case "mariadb":
            return await updateMariadbById(serviceId, data);
        case "mongo":
            return await updateMongoById(serviceId, data);
        case "redis":
            return await updateRedisById(serviceId, data);
        case "libsql":
            return await updateLibsqlById(serviceId, data);
        case "game-server":
            return await updateGameServer(serviceId, {
                serverId: data.serverId,
            });
    }
};
const updateStatus = async (serviceType, serviceId, status) => {
    switch (serviceType) {
        case "application":
            return await updateApplication(serviceId, { applicationStatus: status });
        case "compose":
            return await updateCompose(serviceId, { composeStatus: status });
        case "postgres":
            return await updatePostgresById(serviceId, {
                applicationStatus: status,
            });
        case "mysql":
            return await updateMySqlById(serviceId, { applicationStatus: status });
        case "mariadb":
            return await updateMariadbById(serviceId, { applicationStatus: status });
        case "mongo":
            return await updateMongoById(serviceId, { applicationStatus: status });
        case "redis":
            return await updateRedisById(serviceId, { applicationStatus: status });
        case "libsql":
            return await updateLibsqlById(serviceId, { applicationStatus: status });
        case "game-server":
            return await updateGameServer(serviceId, { gameServerStatus: status });
    }
};
const q = (value) => quote([value]);
const runOn = (serverId, command) => serverId ? execAsyncRemote(serverId, command) : execAsync(command);
const errorMessage = (error) => error instanceof Error ? error.message : String(error);
const directoryExists = async (serverId, directory) => {
    const { stdout } = await runOn(serverId, `[ -d ${q(directory)} ] && echo yes || echo no`);
    return stdout.trim() === "yes";
};
const formatBytes = (bytes) => {
    const mib = bytes / (1024 * 1024);
    if (mib < 1)
        return `${(bytes / 1024).toFixed(1)} KiB`;
    if (mib < 1024)
        return `${mib.toFixed(1)} MiB`;
    return `${(mib / 1024).toFixed(2)} GiB`;
};
export const volumeExportCommand = (volume) => `docker run --rm -v ${q(volume)}:/data:ro alpine tar -czf - --numeric-owner -C /data .`;
export const volumeImportCommand = (volume) => `docker volume create ${q(volume)} >/dev/null && docker run --rm -i -v ${q(volume)}:/data alpine tar -xzf - --numeric-owner -C /data`;
export const directoryExportCommand = (directory) => `COPYFILE_DISABLE=1 tar -czf - --numeric-owner -C ${q(directory)} .`;
export const directoryImportCommand = (directory) => `mkdir -p ${q(directory)} && tar -xzf - --numeric-owner -C ${q(directory)}`;
const PROGRESS_STEP = 64 * 1024 * 1024;
const copyStream = async (label, source, target, log) => {
    let reported = 0;
    const bytes = await pipeBetweenServers({
        source,
        target,
        onProgress: (transferred) => {
            if (transferred - reported >= PROGRESS_STEP) {
                reported = transferred;
                log(`  ${label}: ${formatBytes(transferred)} transferred`);
            }
        },
    });
    log(`  ${label}: done (${formatBytes(bytes)})`);
};
const listVolumes = async (service) => {
    const names = new Set();
    for (const mount of service.mounts) {
        if (mount.type === "volume" && mount.volumeName) {
            names.add(mount.volumeName);
        }
    }
    if (isCompose(service)) {
        const project = q(service.appName);
        const { stdout } = await runOn(service.serverId ?? null, `docker volume ls -q --filter label=com.docker.compose.project=${project}; docker volume ls -q --filter label=com.docker.stack.namespace=${project}`);
        for (const line of stdout.split("\n")) {
            const name = line.trim();
            if (name)
                names.add(name);
        }
    }
    return [...names];
};
const listBindMounts = (service) => [
    ...new Set(service.mounts
        .filter((mount) => mount.type === "bind" && mount.hostPath)
        .map((mount) => mount.hostPath)),
];
const stopOnSource = async (service, log) => {
    if (isGameServer(service)) {
        await runOn(service.serverId ?? null, `docker stop ${q(service.appName)}`);
        return;
    }
    if (isCompose(service)) {
        try {
            await stopCompose(service.composeId);
        }
        catch (error) {
            log(`  Could not stop compose: ${errorMessage(error)}`);
        }
        return;
    }
    await runOn(service.serverId ?? null, `docker service scale ${q(service.appName)}=0 >/dev/null 2>&1 || true`);
};
const startOnSource = async (service, log) => {
    if (isGameServer(service)) {
        await runOn(service.serverId ?? null, `docker start ${q(service.appName)}`);
        return;
    }
    if (isCompose(service)) {
        if (service.composeType === "stack") {
            log("  Stack was removed on the source server, run Deploy to bring it back");
            return;
        }
        try {
            await startCompose(service.composeId);
        }
        catch (error) {
            log(`  Could not start compose: ${errorMessage(error)}`);
        }
        return;
    }
    const replicas = isApplication(service) ? service.replicas : 1;
    await runOn(service.serverId ?? null, `docker service scale ${q(service.appName)}=${replicas} >/dev/null 2>&1 || true`);
};
const resolveNetworkIds = async (networkIds, targetServerId) => {
    if (!networkIds || networkIds.length === 0) {
        return { kept: [], dropped: [] };
    }
    const rows = await db.query.network.findMany({
        where: inArray(network.networkId, networkIds),
        columns: { networkId: true, name: true, serverId: true },
    });
    return {
        kept: rows
            .filter((row) => (row.serverId ?? null) === targetServerId)
            .map((row) => row.networkId),
        dropped: rows
            .filter((row) => (row.serverId ?? null) !== targetServerId)
            .map((row) => row.name),
    };
};
const moveTraefikConfig = async (source, moved, log) => {
    const config = source.serverId
        ? await readRemoteConfig(source.serverId, source.appName)
        : readConfig(source.appName);
    if (config) {
        if (moved.serverId) {
            await writeConfigRemote(moved.serverId, moved.appName, config);
        }
        else {
            await writeConfig(moved.appName, config);
        }
    }
    for (const domain of moved.domains) {
        if (domain.https) {
            const { updateDomainById } = await import("./domain.js");
            const updated = await updateDomainById(domain.domainId, { host: domain.host });
            domain.tlsPlan = updated?.tlsPlan ?? null;
        }
        await manageDomain(moved, domain);
    }
    for (const security of moved.security) {
        await createSecurityMiddleware(moved, security);
    }
    for (const redirect of moved.redirects) {
        await createRedirectMiddleware(moved, redirect);
    }
    log(`  Traefik configuration recreated (${moved.domains.length} domains)`);
};
const removeSourceTraefikConfig = async (source) => {
    for (const domain of source.domains) {
        await removePathMiddlewares(source, domain.uniqueConfigKey);
        await removeForwardAuthMiddleware(source, domain.uniqueConfigKey);
    }
    await deleteAllMiddlewares(source);
    await removeTraefikConfig(source.appName, source.serverId);
};
const moveDeploymentLogs = async (service, targetServerId, log) => {
    const sourceServerId = service.serverId ?? null;
    const from = path.join(paths(!!sourceServerId).LOGS_PATH, service.appName);
    const to = path.join(paths(!!targetServerId).LOGS_PATH, service.appName);
    if (!(await directoryExists(sourceServerId, from)))
        return;
    log("Copying deployment logs");
    await copyStream("deployment logs", { serverId: sourceServerId, command: directoryExportCommand(from) }, { serverId: targetServerId, command: directoryImportCommand(to) }, log);
    if (from !== to) {
        await db
            .update(deployments)
            .set({ logPath: sql `replace(${deployments.logPath}, ${from}, ${to})` })
            .where(isCompose(service)
            ? eq(deployments.composeId, service.composeId)
            : isGameServer(service)
                ? eq(deployments.gameServerId, service.gameServerId)
                : eq(deployments.applicationId, service.applicationId));
    }
    await runOn(sourceServerId, `rm -rf ${q(from)}`);
};
const cleanupSource = async (service, volumes, removeSourceData, log) => {
    const serverId = service.serverId ?? null;
    const steps = [];
    if (isApplication(service)) {
        steps.push(() => removeSourceTraefikConfig(service), () => removeService(service.appName, serverId), () => removeDirectoryCode(service.appName, serverId), () => removeMonitoringDirectory(service.appName, serverId));
    }
    else if (isCompose(service)) {
        steps.push(() => removeCompose(service, removeSourceData));
    }
    else if (isGameServer(service)) {
        steps.push(() => removeGameServer(service, removeSourceData));
    }
    else {
        steps.push(() => removeService(service.appName, serverId), () => removeDirectoryCode(service.appName, serverId));
    }
    if (removeSourceData && volumes.length > 0) {
        steps.push(() => runOn(serverId, `docker volume rm ${volumes.map(q).join(" ")} >/dev/null 2>&1 || true`));
    }
    for (const step of steps) {
        try {
            await step();
        }
        catch (error) {
            log(`  Warning: ${errorMessage(error)}`);
        }
    }
    if (!removeSourceData && volumes.length > 0) {
        log(`  Volumes kept on the source server: ${volumes.join(", ")}`);
    }
};
const deployOnTarget = async (serviceType, serviceId, targetName, log) => {
    log(`Deploying on ${targetName}`);
    const deployment = {
        titleLog: "Deploy after transfer",
        descriptionLog: `Transferred to ${targetName}`,
    };
    switch (serviceType) {
        case "application":
            log("Follow the Deployments tab for the build log");
            await updateStatus(serviceType, serviceId, "running");
            return await deployApplication({
                applicationId: serviceId,
                ...deployment,
            });
        case "compose":
            log("Follow the Deployments tab for the build log");
            await updateStatus(serviceType, serviceId, "running");
            return await deployCompose({ composeId: serviceId, ...deployment });
        case "postgres":
            return await deployPostgres(serviceId, log);
        case "mysql":
            return await deployMySql(serviceId, log);
        case "mariadb":
            return await deployMariadb(serviceId, log);
        case "mongo":
            return await deployMongo(serviceId, log);
        case "redis":
            return await deployRedis(serviceId, log);
        case "libsql":
            return await deployLibsql(serviceId, log);
        case "game-server":
            return await deployGameServer({
                gameServerId: serviceId,
                title: deployment.titleLog,
                description: deployment.descriptionLog,
            });
    }
};
export const transferService = async (input, log) => {
    const { serviceType, serviceId, targetServerId, removeSourceData } = input;
    const service = await findService(serviceType, serviceId);
    if (service.environment.project.organizationId !== input.organizationId) {
        throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "You are not authorized to transfer this service",
        });
    }
    const sourceServerId = service.serverId ?? null;
    if (sourceServerId === targetServerId) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "The service is already on the selected server",
        });
    }
    const targetServer = targetServerId
        ? await findServerById(targetServerId)
        : null;
    if (targetServer) {
        if (targetServer.organizationId !== input.organizationId) {
            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: "You are not authorized to use the target server",
            });
        }
        if (targetServer.serverStatus !== "active" ||
            targetServer.serverType !== "deploy") {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "The target server is not available for deployments",
            });
        }
    }
    const sourceName = service.server?.name ?? "Aether Mailer Server";
    const targetName = targetServer?.name ?? "Aether Mailer Server";
    const originalNetworkIds = "networkIds" in service ? service.networkIds : undefined;
    let switched = false;
    let volumes = [];
    log(`Transferring ${service.appName} from ${sourceName} to ${targetName}`);
    try {
        log(`Stopping service on ${sourceName}`);
        await stopOnSource(service, log);
        await updateStatus(serviceType, serviceId, "running");
        volumes = await listVolumes(service);
        const bindMounts = listBindMounts(service);
        log(`Found ${volumes.length} volume(s) and ${bindMounts.length} bind mount(s)`);
        for (const volume of volumes) {
            log(`Copying volume ${volume}`);
            await copyStream(volume, { serverId: sourceServerId, command: volumeExportCommand(volume) }, { serverId: targetServerId, command: volumeImportCommand(volume) }, log);
        }
        for (const hostPath of bindMounts) {
            if (!(await directoryExists(sourceServerId, hostPath))) {
                log(`Skipping bind mount ${hostPath}: not found on ${sourceName}`);
                continue;
            }
            log(`Copying bind mount ${hostPath}`);
            await copyStream(hostPath, {
                serverId: sourceServerId,
                command: directoryExportCommand(hostPath),
            }, {
                serverId: targetServerId,
                command: directoryImportCommand(hostPath),
            }, log);
        }
        const networks = await resolveNetworkIds(originalNetworkIds, targetServerId);
        if (networks.dropped.length > 0) {
            log(`Detaching networks not available on ${targetName}: ${networks.dropped.join(", ")}`);
        }
        await updateServer(serviceType, serviceId, {
            serverId: targetServerId,
            networkIds: originalNetworkIds === undefined ? undefined : networks.kept,
        });
        switched = true;
        const moved = await findService(serviceType, serviceId);
        const fileMounts = moved.mounts.filter((mount) => mount.type === "file");
        if (fileMounts.length > 0) {
            log(`Recreating ${fileMounts.length} file mount(s) on ${targetName}`);
            for (const mount of fileMounts) {
                await createFileMount(mount.mountId);
            }
        }
        if (isApplication(service) && isApplication(moved)) {
            log(`Recreating Traefik configuration on ${targetName}`);
            await moveTraefikConfig(service, moved, log);
        }
        if (isApplication(service) ||
            isCompose(service) ||
            isGameServer(service)) {
            await moveDeploymentLogs(service, targetServerId, log);
        }
        // Source cleanup is deliberately deferred until the target deployment
        // succeeds. Deleting source data before that point would make a failed
        // transfer unrecoverable when removeSourceData is set.
    }
    catch (error) {
        if (switched) {
            await updateServer(serviceType, serviceId, {
                serverId: sourceServerId,
                networkIds: originalNetworkIds,
            });
        }
        log(`Data already copied to ${targetName} was left in place`);
        log(`Restoring service on ${sourceName}`);
        await startOnSource(service, log);
        await updateStatus(serviceType, serviceId, "error");
        throw error;
    }
    try {
        await deployOnTarget(serviceType, serviceId, targetName, log);
    }
    catch (error) {
        // The switch already happened, but the source was not cleaned up. Roll
        // ownership and runtime back to the source so a failed target deployment
        // never leaves the service stranded or deletes the only copy of its data.
        if (switched) {
            log(`Deployment on ${targetName} failed, rolling back to ${sourceName}`);
            await updateServer(serviceType, serviceId, {
                serverId: sourceServerId,
                networkIds: originalNetworkIds,
            });
            await startOnSource(service, log);
        }
        await updateStatus(serviceType, serviceId, "error");
        log(`Source data on ${sourceName} was left intact`);
        throw error;
    }
    log(`Cleaning up ${sourceName}`);
    await cleanupSource(service, volumes, removeSourceData, log);
    await updateStatus(serviceType, serviceId, "idle");
    return {
        serviceType,
        serviceId,
        appName: service.appName,
        targetServerId,
        targetName,
    };
};
