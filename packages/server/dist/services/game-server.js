import { promises as fsPromises } from "node:fs";
import { parse as parseEnv } from "dotenv";
import { db } from "../db/index.js";
import { buildAppName, deployments, environments, gameServers, mounts, ports, } from "../db/schema/index.js";
import { getGameTemplate } from "../game-templates/index.js";
import { getAdvancedStats } from "../monitoring/utils.js";
import { buildGameServerDeployScript, buildGameServerEnvFile, getGameServerDirectory, } from "../utils/builders/game-server.js";
import { getContainerLogs } from "../services/docker.js";
import { execAsync, execAsyncRemote, } from "../utils/process/execAsync.js";
import { redactSecrets } from "../utils/security/redact.js";
import { findPortConflict } from "../utils/network/ports.js";
import { generatePassword } from "../templates/index.js";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { quote } from "shell-quote";
import { createDeploymentGameServer, updateDeploymentStatus, } from "./deployment.js";
import { assertServiceQuotaChange, hasResourceLimitChange, } from "./project-quota.js";
import { validUniqueServerAppName } from "./project.js";
const runOn = (serverId, command) => serverId ? execAsyncRemote(serverId, command) : execAsync(command);
/**
 * Validates a game server configuration against its project quota. Game
 * servers declare CPU/memory limits like applications, so they participate in
 * the same logical quota as the other resource services.
 */
export const assertGameServerQuota = async ({ projectId, gameServerId, current, changes, }) => assertServiceQuotaChange({
    projectId,
    serviceType: "game-server",
    serviceId: gameServerId,
    current,
    changes,
});
export const createGameServer = async (input, options) => {
    const gameType = input.gameType ?? "minecraft";
    const variant = input.variant ?? "paper";
    const template = getGameTemplate(gameType, variant);
    const appName = buildAppName("game", input.appName);
    const appNameAvailable = await validUniqueServerAppName(appName);
    if (!appNameAvailable) {
        throw new TRPCError({
            code: "CONFLICT",
            message: "A service with this 'AppName' already exists",
        });
    }
    const { port, enableUdp } = input;
    const publishedPort = port ?? template.defaultPort;
    const rconPassword = generatePassword(24);
    const dataVolumeName = `${appName}-data`;
    const eulaAccepted = input.eulaAccepted ?? false;
    const environment = await db.query.environments.findFirst({
        where: eq(environments.environmentId, input.environmentId),
        columns: { projectId: true },
    });
    if (environment) {
        await assertGameServerQuota({
            projectId: environment.projectId,
            gameServerId: "",
            current: {},
            changes: input,
        });
    }
    const created = await db.transaction(async (tx) => {
        const inserted = await tx
            .insert(gameServers)
            .values({
            name: input.name,
            description: input.description,
            environmentId: input.environmentId,
            serverId: input.serverId ?? null,
            appName,
            gameType: gameType,
            variant: variant,
            version: input.version || template.defaultVersion,
            image: input.image || template.defaultImage,
            memoryLimit: input.memoryLimit || template.defaultMemoryLimit,
            memoryReservation: input.memoryReservation ?? template.defaultMemoryReservation,
            cpuLimit: input.cpuLimit ?? null,
            cpuReservation: input.cpuReservation ?? null,
            motd: input.motd ?? null,
            difficulty: input.difficulty ?? "easy",
            gamemode: input.gamemode ?? "survival",
            maxPlayers: input.maxPlayers ?? 20,
            onlineMode: input.onlineMode ?? true,
            whitelistEnabled: input.whitelistEnabled ?? false,
            settings: input.settings ?? null,
            env: input.env ?? null,
            rconPort: template.rconPort,
            rconPassword,
            eulaAccepted,
            eulaAcceptedAt: eulaAccepted ? new Date().toISOString() : null,
            eulaAcceptedBy: eulaAccepted
                ? (options?.acceptedByUserId ?? null)
                : null,
            dataVolumeName,
            gameServerStatus: "idle",
        })
            .returning()
            .then((rows) => rows[0]);
        if (!inserted) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the game server",
            });
        }
        const portRows = [
            {
                gameServerId: inserted.gameServerId,
                publishedPort,
                targetPort: template.containerPort,
                protocol: "tcp",
                publishMode: "host",
            },
        ];
        if (enableUdp) {
            portRows.push({
                gameServerId: inserted.gameServerId,
                publishedPort,
                targetPort: template.containerPort,
                protocol: "udp",
                publishMode: "host",
            });
        }
        await tx.insert(ports).values(portRows);
        return inserted;
    });
    return created;
};
export const findGameServerById = async (gameServerId) => {
    const gameServer = await db.query.gameServers.findFirst({
        where: eq(gameServers.gameServerId, gameServerId),
        with: {
            environment: { with: { project: true } },
            server: true,
            ports: true,
            mounts: true,
            volumeBackups: true,
            deployments: {
                orderBy: desc(deployments.createdAt),
                limit: 20,
            },
        },
    });
    if (!gameServer) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Game server not found",
        });
    }
    return gameServer;
};
export const findGameServersByServerId = async (serverId) => db.query.gameServers.findMany({
    where: eq(gameServers.serverId, serverId),
    with: { ports: true },
});
export const updateGameServer = async (gameServerId, data) => {
    const { appName, ...rest } = data;
    if (hasResourceLimitChange(rest)) {
        const current = await findGameServerById(gameServerId);
        await assertGameServerQuota({
            projectId: current.environment.project.projectId,
            gameServerId,
            current,
            changes: rest,
        });
    }
    const result = await db
        .update(gameServers)
        .set(rest)
        .where(eq(gameServers.gameServerId, gameServerId))
        .returning()
        .then((rows) => rows[0]);
    if (!result) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Game server not found",
        });
    }
    return result;
};
export const acceptGameServerEula = async ({ gameServerId, userId, }) => updateGameServer(gameServerId, {
    eulaAccepted: true,
    eulaAcceptedAt: new Date().toISOString(),
    eulaAcceptedBy: userId,
});
const resolveGameServerEnv = (gameServer, rconPassword) => {
    const template = getGameTemplate(gameServer.gameType, gameServer.variant);
    const managed = template.buildEnv({ gameServer, rconPassword });
    const extra = gameServer.env ? parseEnv(gameServer.env) : {};
    // Free-form env can add or override anything the template does not manage;
    // enforced values (EULA, RCON, port) always win.
    return { template, env: { ...extra, ...managed } };
};
/**
 * Creates the deployment row, writes the env file next to the container
 * config and runs `docker run` on the target server (or locally).
 */
export const deployGameServer = async ({ gameServerId, title = "Manual deployment", description = "", }) => {
    const gameServer = await findGameServerById(gameServerId);
    if (!gameServer.eulaAccepted) {
        throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "You must accept the game license before deploying this game server",
        });
    }
    const rconPassword = gameServer.rconPassword && gameServer.rconPassword.length > 0
        ? gameServer.rconPassword
        : generatePassword(24);
    if (rconPassword !== gameServer.rconPassword) {
        await updateGameServer(gameServerId, { rconPassword });
    }
    const { template, env } = resolveGameServerEnv(gameServer, rconPassword);
    const portMappings = gameServer.ports.map((port) => ({
        publishedPort: port.publishedPort,
        targetPort: port.targetPort,
        protocol: port.protocol,
    }));
    if (portMappings.length === 0) {
        // A game server without a published port is unreachable; fall back to
        // the template default rather than starting a container nobody can join.
        portMappings.push({
            publishedPort: template.defaultPort,
            targetPort: template.containerPort,
            protocol: "tcp",
        });
    }
    const deployment = await createDeploymentGameServer({
        gameServerId,
        title,
        description,
    });
    const script = buildGameServerDeployScript({
        gameServer: { ...gameServer, rconPassword },
        template,
        envFile: buildGameServerEnvFile(env),
        ports: portMappings,
    });
    const commandWithLog = `(${script}) >> ${quote([deployment.logPath])} 2>&1`;
    try {
        await updateGameServer(gameServerId, { gameServerStatus: "running" });
        await runOn(gameServer.serverId ?? null, commandWithLog);
        await updateDeploymentStatus(deployment.deploymentId, "done");
        await updateGameServer(gameServerId, {
            gameServerStatus: "running",
            resolvedVersion: gameServer.version === "latest" ? undefined : gameServer.version,
        });
        return deployment;
    }
    catch (error) {
        const message = redactSecrets(error instanceof Error ? error.message : String(error));
        await updateDeploymentStatus(deployment.deploymentId, "error");
        await updateGameServer(gameServerId, { gameServerStatus: "error" });
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Game server deployment failed: ${message}`,
        });
    }
};
export const startGameServer = async (gameServerId) => {
    const gameServer = await findGameServerById(gameServerId);
    await runOn(gameServer.serverId ?? null, `docker start ${quote([gameServer.appName])}`);
    await updateGameServer(gameServerId, { gameServerStatus: "running" });
    return true;
};
export const stopGameServer = async (gameServerId) => {
    const gameServer = await findGameServerById(gameServerId);
    await runOn(gameServer.serverId ?? null, `docker stop ${quote([gameServer.appName])}`);
    await updateGameServer(gameServerId, { gameServerStatus: "idle" });
    return true;
};
export const restartGameServer = async (gameServerId) => {
    const gameServer = await findGameServerById(gameServerId);
    await runOn(gameServer.serverId ?? null, `docker restart ${quote([gameServer.appName])}`);
    await updateGameServer(gameServerId, { gameServerStatus: "running" });
    return true;
};
export const removeGameServer = async (gameServer, deleteVolumes) => {
    const commands = [
        `docker rm -f ${quote([gameServer.appName])} >/dev/null 2>&1 || true`,
    ];
    if (deleteVolumes) {
        commands.push(`docker volume rm ${quote([gameServer.dataVolumeName])} >/dev/null 2>&1 || true`);
    }
    const directory = getGameServerDirectory(gameServer.appName, gameServer.serverId);
    commands.push(`rm -rf ${quote([directory])} || true`);
    await runOn(gameServer.serverId ?? null, commands.join("; "));
    return true;
};
export const sendGameServerCommand = async ({ gameServerId, command, }) => {
    const gameServer = await findGameServerById(gameServerId);
    const { stdout, stderr } = await runOn(gameServer.serverId ?? null, `docker exec ${quote([gameServer.appName])} rcon-cli ${quote([command])}`);
    return {
        stdout: redactSecrets(stdout.trim()),
        stderr: redactSecrets(stderr.trim()),
    };
};
export const getGameServerLogs = async (gameServerId, tail = 100) => {
    const gameServer = await findGameServerById(gameServerId);
    return getContainerLogs(gameServer.appName, tail, "all", undefined, gameServer.serverId);
};
export const getGameServerStats = async (gameServerId) => {
    const gameServer = await findGameServerById(gameServerId);
    return getAdvancedStats(gameServer.appName);
};
export const findGameServerPorts = async (gameServerId) => db.query.ports.findMany({
    where: eq(ports.gameServerId, gameServerId),
});
export const createGameServerPort = async (input) => {
    return db.transaction(async (tx) => {
        await tx.execute(sql `select pg_advisory_xact_lock(hashtext(${`game-server:${input.gameServerId}`}))`);
        const existing = await tx.query.ports.findMany({
            where: eq(ports.gameServerId, input.gameServerId),
        });
        const conflict = findPortConflict(input, existing);
        if (conflict) {
            throw new TRPCError({ code: "BAD_REQUEST", message: conflict.message });
        }
        const created = await tx
            .insert(ports)
            .values({
            gameServerId: input.gameServerId,
            publishedPort: input.publishedPort,
            targetPort: input.targetPort,
            protocol: input.protocol,
            publishMode: input.publishMode,
        })
            .returning()
            .then((rows) => rows[0]);
        if (!created) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error inserting port",
            });
        }
        return created;
    });
};
export const updateGameServerPort = async ({ gameServerId, ...input }) => {
    return db.transaction(async (tx) => {
        await tx.execute(sql `select pg_advisory_xact_lock(hashtext(${`game-server:${gameServerId}`}))`);
        const existing = await tx.query.ports.findMany({
            where: eq(ports.gameServerId, gameServerId),
        });
        const conflict = findPortConflict(input, existing.filter((entry) => entry.portId !== input.portId));
        if (conflict) {
            throw new TRPCError({ code: "BAD_REQUEST", message: conflict.message });
        }
        const updated = await tx
            .update(ports)
            .set({
            publishedPort: input.publishedPort,
            targetPort: input.targetPort,
            protocol: input.protocol,
            publishMode: input.publishMode,
        })
            .where(and(eq(ports.portId, input.portId), eq(ports.gameServerId, gameServerId)))
            .returning()
            .then((rows) => rows[0]);
        if (!updated) {
            throw new TRPCError({ code: "NOT_FOUND", message: "Port not found" });
        }
        return updated;
    });
};
export const removeGameServerPort = async ({ gameServerId, portId, }) => {
    const removed = await db
        .delete(ports)
        .where(and(eq(ports.portId, portId), eq(ports.gameServerId, gameServerId)))
        .returning()
        .then((rows) => rows[0]);
    if (!removed) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Port not found" });
    }
    return removed;
};
/**
 * Ensures the default `/data` volume mount row exists. Volume backups and the
 * server transfer flow rely on mount rows to know which volumes belong to a
 * service.
 */
export const ensureGameServerDataMount = async (gameServerId) => {
    const gameServer = await findGameServerById(gameServerId);
    const existing = gameServer.mounts.find((mount) => mount.type === "volume" && mount.mountPath === "/data");
    if (existing) {
        return existing;
    }
    return db
        .insert(mounts)
        .values({
        type: "volume",
        serviceType: "game-server",
        gameServerId,
        volumeName: gameServer.dataVolumeName,
        mountPath: "/data",
    })
        .returning()
        .then((rows) => rows[0]);
};
/**
 * Rewrites the env file without starting the container. Used by updates that
 * change gameplay settings: the new values apply on the next restart.
 */
export const writeGameServerEnvFile = async (gameServerId) => {
    const gameServer = await findGameServerById(gameServerId);
    const rconPassword = gameServer.rconPassword && gameServer.rconPassword.length > 0
        ? gameServer.rconPassword
        : generatePassword(24);
    const { env } = resolveGameServerEnv(gameServer, rconPassword);
    const directory = getGameServerDirectory(gameServer.appName, gameServer.serverId);
    const envPath = `${directory}/game.env`;
    const encoded = Buffer.from(buildGameServerEnvFile(env), "utf8").toString("base64");
    if (gameServer.serverId) {
        await execAsyncRemote(gameServer.serverId, `mkdir -p ${quote([directory])} && echo ${quote([encoded])} | base64 -d > ${quote([envPath])} && chmod 600 ${quote([envPath])}`);
    }
    else {
        await fsPromises.mkdir(directory, { recursive: true });
        await fsPromises.writeFile(envPath, buildGameServerEnvFile(env), {
            mode: 0o600,
        });
    }
    return envPath;
};
