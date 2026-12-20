import { relations } from "drizzle-orm";
import { integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";
import { z } from "zod";
import { applications } from "./application.js";
import { gameServers } from "./game-server.js";
export const protocolType = pgEnum("protocolType", ["tcp", "udp"]);
export const publishModeType = pgEnum("publishModeType", ["ingress", "host"]);
export const ports = pgTable("port", {
    portId: text("portId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    publishedPort: integer("publishedPort").notNull(),
    publishMode: publishModeType("publishMode").notNull().default("host"),
    targetPort: integer("targetPort").notNull(),
    protocol: protocolType("protocol").notNull(),
    applicationId: text("applicationId").references(() => applications.applicationId, { onDelete: "cascade" }),
    gameServerId: text("gameServerId").references(() => gameServers.gameServerId, { onDelete: "cascade" }),
});
export const portsRelations = relations(ports, ({ one }) => ({
    application: one(applications, {
        fields: [ports.applicationId],
        references: [applications.applicationId],
    }),
    gameServer: one(gameServers, {
        fields: [ports.gameServerId],
        references: [gameServers.gameServerId],
    }),
}));
const portNumber = z.number().int().min(1).max(65535);
/**
 * A port belongs to exactly one service owner. Application ports are created
 * through this schema; game servers use `apiCreateGameServerPort`.
 */
export const apiCreatePort = z.object({
    publishedPort: portNumber,
    publishMode: z.enum(["ingress", "host"]).default("ingress"),
    targetPort: portNumber,
    protocol: z.enum(["tcp", "udp"]).default("tcp"),
    applicationId: z.string().min(1),
});
export const apiFindOnePort = z.object({
    portId: z.string().min(1),
});
export const apiUpdatePort = z.object({
    portId: z.string().min(1),
    publishedPort: portNumber,
    publishMode: z.enum(["ingress", "host"]).default("ingress"),
    targetPort: portNumber,
    protocol: z.enum(["tcp", "udp"]).default("tcp"),
});
