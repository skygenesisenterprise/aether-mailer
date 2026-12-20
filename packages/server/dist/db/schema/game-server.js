import { relations } from "drizzle-orm";
import { boolean, integer, jsonb, pgEnum, pgTable, text, } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { nanoid } from "nanoid";
import { z } from "zod";
import { deployments } from "./deployment.js";
import { environments } from "./environment.js";
import { mounts } from "./mount.js";
import { ports } from "./port.js";
import { server } from "./server.js";
import { applicationStatus } from "./shared.js";
import { APP_NAME_MESSAGE, APP_NAME_REGEX, encryptedText, generateAppName, } from "./utils.js";
import { volumeBackups } from "./volume-backups.js";
/**
 * First game supported by the native Game Server service. `gameType` is the
 * game family, `gameVariant` the server implementation. Both are enums so
 * adding a game is an explicit, reviewable schema change rather than a free
 * text field the runtime has to guess about.
 */
export const gameType = pgEnum("gameType", ["minecraft"]);
export const gameVariant = pgEnum("gameVariant", ["paper"]);
export const gameServers = pgTable("game_server", {
    gameServerId: text("gameServerId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    name: text("name").notNull(),
    appName: text("appName")
        .notNull()
        .$defaultFn(() => generateAppName("game-server")),
    description: text("description"),
    environmentId: text("environmentId")
        .notNull()
        .references(() => environments.environmentId, { onDelete: "cascade" }),
    serverId: text("serverId").references(() => server.serverId, {
        onDelete: "cascade",
    }),
    gameType: gameType("gameType").notNull().default("minecraft"),
    variant: gameVariant("variant").notNull().default("paper"),
    version: text("version").notNull().default("latest"),
    resolvedVersion: text("resolvedVersion"),
    image: text("image").notNull().default("itzg/minecraft-server:java21"),
    memoryLimit: text("memoryLimit").notNull().default("2147483648"),
    memoryReservation: text("memoryReservation").default("1073741824"),
    cpuLimit: text("cpuLimit"),
    cpuReservation: text("cpuReservation"),
    rconPort: integer("rconPort").notNull().default(25575),
    motd: text("motd"),
    difficulty: text("difficulty").notNull().default("easy"),
    gamemode: text("gamemode").notNull().default("survival"),
    maxPlayers: integer("maxPlayers").notNull().default(20),
    onlineMode: boolean("onlineMode").notNull().default(true),
    whitelistEnabled: boolean("whitelistEnabled").notNull().default(false),
    settings: jsonb("settings").$type(),
    // The Minecraft EULA cannot be accepted on the user's behalf. We persist who
    // accepted it and when, and refuse to deploy until it is true.
    eulaAccepted: boolean("eulaAccepted").notNull().default(false),
    eulaAcceptedAt: text("eulaAcceptedAt"),
    eulaAcceptedBy: text("eulaAcceptedBy"),
    rconPassword: encryptedText("rconPassword"),
    env: encryptedText("env"),
    dataVolumeName: text("dataVolumeName").notNull(),
    gameServerStatus: applicationStatus("gameServerStatus")
        .notNull()
        .default("idle"),
    createdAt: text("createdAt")
        .notNull()
        .$defaultFn(() => new Date().toISOString()),
});
export const gameServersRelations = relations(gameServers, ({ one, many }) => ({
    environment: one(environments, {
        fields: [gameServers.environmentId],
        references: [environments.environmentId],
    }),
    server: one(server, {
        fields: [gameServers.serverId],
        references: [server.serverId],
    }),
    ports: many(ports),
    mounts: many(mounts),
    volumeBackups: many(volumeBackups),
    deployments: many(deployments),
}));
const createSchema = createInsertSchema(gameServers, {
    name: z.string().min(1).max(120),
    appName: z
        .string()
        .min(1)
        .max(63)
        .regex(APP_NAME_REGEX, APP_NAME_MESSAGE)
        .optional(),
    description: z.string().optional(),
    environmentId: z.string().min(1),
    serverId: z.string().min(1).nullable().optional(),
    gameType: z.enum(["minecraft"]),
    variant: z.enum(["paper"]),
    version: z.string().min(1).max(64).optional(),
    image: z.string().min(1).max(255).optional(),
    memoryLimit: z.string().regex(/^[0-9]+$/).optional(),
    memoryReservation: z.string().regex(/^[0-9]+$/).nullable().optional(),
    cpuLimit: z.string().regex(/^[0-9]+$/).nullable().optional(),
    cpuReservation: z.string().regex(/^[0-9]+$/).nullable().optional(),
    motd: z.string().max(120).optional(),
    difficulty: z.enum(["peaceful", "easy", "normal", "hard"]).optional(),
    gamemode: z
        .enum(["survival", "creative", "adventure", "spectator"])
        .optional(),
    maxPlayers: z.number().int().min(1).max(1000).optional(),
    onlineMode: z.boolean().optional(),
    whitelistEnabled: z.boolean().optional(),
    settings: z.record(z.string(), z.unknown()).optional(),
    eulaAccepted: z.boolean().optional(),
    env: z.string().optional(),
    rconPassword: z.string().optional(),
    dataVolumeName: z.string().min(1).max(255),
    gameServerStatus: z.enum(["idle", "running", "done", "error"]).optional(),
});
export const apiCreateGameServer = createSchema
    .pick({
    name: true,
    description: true,
    environmentId: true,
    serverId: true,
    appName: true,
    gameType: true,
    variant: true,
    version: true,
    image: true,
    memoryLimit: true,
    memoryReservation: true,
    cpuLimit: true,
    cpuReservation: true,
    motd: true,
    difficulty: true,
    gamemode: true,
    maxPlayers: true,
    onlineMode: true,
    whitelistEnabled: true,
    settings: true,
    eulaAccepted: true,
    env: true,
})
    .extend({
    /** Published game port on the host. */
    port: z.number().int().min(1).max(65535).optional().default(25565),
    /** Also publish the same port over UDP. */
    enableUdp: z.boolean().optional().default(false),
});
export const apiFindGameServer = z.object({
    gameServerId: z.string().min(1),
});
export const apiUpdateGameServer = createSchema
    .partial()
    .extend({
    gameServerId: z.string().min(1),
})
    .omit({
    // Ownership and derived fields are never edited directly.
    environmentId: true,
    dataVolumeName: true,
    gameServerStatus: true,
});
export const apiDeleteGameServer = z.object({
    gameServerId: z.string().min(1),
    deleteVolumes: z.boolean().optional().default(false),
});
export const apiDeployGameServer = z.object({
    gameServerId: z.string().min(1),
    title: z.string().optional(),
    description: z.string().optional(),
});
export const apiGameServerCommand = z.object({
    gameServerId: z.string().min(1),
    command: z.string().min(1).max(2000),
});
export const apiCreateGameServerPort = z.object({
    gameServerId: z.string().min(1),
    publishedPort: z.number().int().min(1).max(65535),
    targetPort: z.number().int().min(1).max(65535),
    protocol: z.enum(["tcp", "udp"]).default("tcp"),
    publishMode: z.enum(["ingress", "host"]).default("host"),
});
export const apiUpdateGameServerPort = z.object({
    portId: z.string().min(1),
    publishedPort: z.number().int().min(1).max(65535),
    targetPort: z.number().int().min(1).max(65535),
    protocol: z.enum(["tcp", "udp"]),
    publishMode: z.enum(["ingress", "host"]).default("host"),
});
export const apiDeleteGameServerPort = z.object({
    portId: z.string().min(1),
});
export const minecraftEulaUrl = "https://aka.ms/MinecraftEULA";
