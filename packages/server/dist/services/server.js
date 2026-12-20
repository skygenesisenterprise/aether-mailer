import { db } from "../db/index.js";
import { member, organization, server, } from "../db/schema/index.js";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { provisionSshKey, removeSshKey, testSshConnection, verifyKeyBasedConnection, } from "../utils/ssh/index.js";
export const createServer = async (input, organizationId) => {
    const newServer = await db
        .insert(server)
        .values({
        ...input,
        organizationId: organizationId,
        createdAt: new Date().toISOString(),
    })
        .returning()
        .then((value) => value[0]);
    if (!newServer) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the server",
        });
    }
    return newServer;
};
export const findServerById = async (serverId) => {
    const currentServer = await db.query.server.findFirst({
        where: eq(server.serverId, serverId),
        with: {
            deployments: true,
            sshKey: true,
        },
    });
    if (!currentServer) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Server not found",
        });
    }
    return currentServer;
};
/**
 * Removes the SSH private key material from a server record before it is sent
 * to a client. `findServerById` eagerly loads the `sshKey` relation (needed for
 * server-side SSH operations), but the private key must never leave the server:
 * no client feature consumes it, and returning it exposed it to any member with
 * only `server:read`. Server-side callers keep using `findServerById` directly.
 */
export const redactServerSshKey = (serverRecord) => {
    if (!serverRecord.sshKey) {
        return serverRecord;
    }
    return {
        ...serverRecord,
        sshKey: { ...serverRecord.sshKey, privateKey: "" },
    };
};
export const findServersByUserId = async (userId) => {
    const orgs = await db.query.organization.findMany({
        where: eq(organization.ownerId, userId),
        with: {
            servers: true,
        },
    });
    const servers = orgs.flatMap((org) => org.servers);
    return servers;
};
export const deleteServer = async (serverId) => {
    const currentServer = await db
        .delete(server)
        .where(eq(server.serverId, serverId))
        .returning()
        .then((value) => value[0]);
    return currentServer;
};
/**
 * Verifies password-based SSH connectivity and resolves the account
 * privileges without changing anything on the server.
 */
export const testSshConnectionWithPassword = async ({ host, port, username, password, }) => {
    return testSshConnection({ host, port, username, password });
};
/**
 * Installs Aether Mailer's public key on the server. Delegates to the dedicated SSH
 * provisioning layer, which validates the account can manage its own SSH
 * configuration (root or passwordless sudo) and makes the installation
 * idempotent.
 */
export const installSshKeyWithPassword = async ({ host, port, username, password, publicKey, }) => {
    await provisionSshKey({ host, port, username, password, publicKey });
};
export const removeSshKeyWithPassword = async ({ host, port, username, password, publicKey, }) => {
    await removeSshKey({ host, port, username, password, publicKey });
};
/**
 * Opens a second, key-based SSH connection to confirm the installed key grants
 * access before the server is persisted as manageable.
 */
export const verifySshKeyConnection = async ({ host, port, username, privateKey, }) => {
    return verifyKeyBasedConnection({ host, port, username, privateKey });
};
export const haveActiveServices = async (serverId) => {
    const currentServer = await db.query.server.findFirst({
        where: eq(server.serverId, serverId),
        columns: { serverId: true },
        with: {
            applications: { columns: { applicationId: true } },
            compose: { columns: { composeId: true } },
            libsql: { columns: { libsqlId: true } },
            mariadb: { columns: { mariadbId: true } },
            mongo: { columns: { mongoId: true } },
            mysql: { columns: { mysqlId: true } },
            postgres: { columns: { postgresId: true } },
            redis: { columns: { redisId: true } },
        },
    });
    if (!currentServer) {
        return false;
    }
    const total = currentServer?.applications?.length +
        currentServer?.compose?.length +
        currentServer?.libsql?.length +
        currentServer?.mariadb?.length +
        currentServer?.mongo?.length +
        currentServer?.mysql?.length +
        currentServer?.postgres?.length +
        currentServer?.redis?.length;
    if (total === 0) {
        return false;
    }
    return true;
};
export const SERVICE_TYPES_BY_SERVER = [
    { type: "application", relation: "applications", idColumn: "applicationId" },
    { type: "compose", relation: "compose", idColumn: "composeId" },
    { type: "postgres", relation: "postgres", idColumn: "postgresId" },
    { type: "mysql", relation: "mysql", idColumn: "mysqlId" },
    { type: "mariadb", relation: "mariadb", idColumn: "mariadbId" },
    { type: "mongo", relation: "mongo", idColumn: "mongoId" },
    { type: "redis", relation: "redis", idColumn: "redisId" },
    { type: "libsql", relation: "libsql", idColumn: "libsqlId" },
];
export const getServicesByServerId = async (serverId) => {
    const currentServer = await db.query.server.findFirst({
        where: eq(server.serverId, serverId),
        columns: { serverId: true },
        with: {
            applications: {
                columns: { applicationId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
            compose: {
                columns: { composeId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
            postgres: {
                columns: { postgresId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
            mysql: {
                columns: { mysqlId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
            mariadb: {
                columns: { mariadbId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
            mongo: {
                columns: { mongoId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
            redis: {
                columns: { redisId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
            libsql: {
                columns: { libsqlId: true, name: true },
                with: { environment: { with: { project: true } } },
            },
        },
    });
    if (!currentServer) {
        return [];
    }
    const services = [];
    for (const { type, relation, idColumn } of SERVICE_TYPES_BY_SERVER) {
        const rows = currentServer[relation];
        for (const row of rows) {
            const projectId = row.environment.project.projectId;
            const environmentId = row.environment.environmentId;
            services.push({
                id: row[idColumn],
                type,
                name: row.name,
                projectId,
                projectName: row.environment.project.name,
                environmentId,
                environmentName: row.environment.name,
                url: `/dashboard/project/${projectId}/environment/${environmentId}/services/${type}/${row[idColumn]}`,
            });
        }
    }
    return services;
};
export const updateServerById = async (serverId, serverData) => {
    const result = await db
        .update(server)
        .set({
        ...serverData,
    })
        .where(eq(server.serverId, serverId))
        .returning()
        .then((res) => res[0]);
    return result;
};
export const getAllServers = async () => {
    const servers = await db.query.server.findMany();
    return servers;
};
export const getAccessibleServerIds = async (session) => {
    const { userId, activeOrganizationId } = session;
    const allOrgServers = await db.query.server.findMany({
        where: eq(server.organizationId, activeOrganizationId),
        columns: {
            serverId: true,
        },
    });
    const memberRecord = await db.query.member.findFirst({
        where: and(eq(member.userId, userId), eq(member.organizationId, activeOrganizationId)),
        columns: { accessedServers: true, role: true },
    });
    if (memberRecord?.role === "owner" || memberRecord?.role === "admin") {
        return new Set(allOrgServers.map((s) => s.serverId));
    }
    return new Set(memberRecord?.accessedServers ?? []);
};
