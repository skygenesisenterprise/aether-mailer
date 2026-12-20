import { relations } from "drizzle-orm";
import { bigint, boolean, integer, json, pgTable, text, } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { nanoid } from "nanoid";
import { z } from "zod";
import { backups } from "./backups.js";
import { environments } from "./environment.js";
import { mounts } from "./mount.js";
import { server } from "./server.js";
import { applicationStatus, EndpointSpecSwarmSchema, HealthCheckSwarmSchema, LabelsSwarmSchema, NetworkSwarmSchema, PlacementSwarmSchema, RestartPolicySwarmSchema, ServiceModeSwarmSchema, UlimitsSwarmSchema, UpdateConfigSwarmSchema, } from "./shared.js";
import { APP_NAME_MESSAGE, APP_NAME_REGEX, DATABASE_PASSWORD_MESSAGE, DATABASE_PASSWORD_REGEX, encryptedText, generateAppName, } from "./utils.js";
export const mongo = pgTable("mongo", {
    mongoId: text("mongoId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    name: text("name").notNull(),
    appName: text("appName")
        .notNull()
        .$defaultFn(() => generateAppName("mongo"))
        .unique(),
    description: text("description"),
    databaseUser: text("databaseUser").notNull(),
    databasePassword: text("databasePassword").notNull(),
    dockerImage: text("dockerImage").notNull().default("mongo:8"),
    command: text("command"),
    args: text("args").array(),
    env: encryptedText("env"),
    memoryReservation: text("memoryReservation"),
    memoryLimit: text("memoryLimit"),
    cpuReservation: text("cpuReservation"),
    cpuLimit: text("cpuLimit"),
    externalPort: integer("externalPort"),
    applicationStatus: applicationStatus("applicationStatus")
        .notNull()
        .default("idle"),
    healthCheckSwarm: json("healthCheckSwarm").$type(),
    restartPolicySwarm: json("restartPolicySwarm").$type(),
    placementSwarm: json("placementSwarm").$type(),
    updateConfigSwarm: json("updateConfigSwarm").$type(),
    rollbackConfigSwarm: json("rollbackConfigSwarm").$type(),
    modeSwarm: json("modeSwarm").$type(),
    labelsSwarm: json("labelsSwarm").$type(),
    networkSwarm: json("networkSwarm").$type(),
    stopGracePeriodSwarm: bigint("stopGracePeriodSwarm", { mode: "number" }),
    endpointSpecSwarm: json("endpointSpecSwarm").$type(),
    ulimitsSwarm: json("ulimitsSwarm").$type(),
    replicas: integer("replicas").default(1).notNull(),
    createdAt: text("createdAt")
        .notNull()
        .$defaultFn(() => new Date().toISOString()),
    environmentId: text("environmentId")
        .notNull()
        .references(() => environments.environmentId, { onDelete: "cascade" }),
    serverId: text("serverId").references(() => server.serverId, {
        onDelete: "cascade",
    }),
    replicaSets: boolean("replicaSets").default(false),
    networkIds: text("networkIds").array().default([]),
    detachAetherMailerNetwork: boolean("detachAetherMailerNetwork")
        .notNull()
        .default(false),
});
export const mongoRelations = relations(mongo, ({ one, many }) => ({
    environment: one(environments, {
        fields: [mongo.environmentId],
        references: [environments.environmentId],
    }),
    backups: many(backups),
    mounts: many(mounts),
    server: one(server, {
        fields: [mongo.serverId],
        references: [server.serverId],
    }),
}));
const createSchema = createInsertSchema(mongo, {
    appName: z
        .string()
        .min(1)
        .max(63)
        .regex(APP_NAME_REGEX, APP_NAME_MESSAGE)
        .optional(),
    createdAt: z.string(),
    mongoId: z.string(),
    name: z.string().min(1),
    databasePassword: z.string().regex(DATABASE_PASSWORD_REGEX, {
        message: DATABASE_PASSWORD_MESSAGE,
    }),
    databaseUser: z.string().min(1),
    dockerImage: z.string().default("mongo:15"),
    command: z.string().optional(),
    args: z.array(z.string()).optional(),
    env: z.string().optional(),
    memoryReservation: z.string().optional(),
    memoryLimit: z.string().optional(),
    cpuReservation: z.string().optional(),
    cpuLimit: z.string().optional(),
    environmentId: z.string(),
    applicationStatus: z.enum(["idle", "running", "done", "error"]),
    externalPort: z.number(),
    description: z.string().optional(),
    serverId: z.string().optional(),
    replicaSets: z.boolean().default(false),
    healthCheckSwarm: HealthCheckSwarmSchema.nullable(),
    restartPolicySwarm: RestartPolicySwarmSchema.nullable(),
    placementSwarm: PlacementSwarmSchema.nullable(),
    updateConfigSwarm: UpdateConfigSwarmSchema.nullable(),
    rollbackConfigSwarm: UpdateConfigSwarmSchema.nullable(),
    modeSwarm: ServiceModeSwarmSchema.nullable(),
    labelsSwarm: LabelsSwarmSchema.nullable(),
    networkSwarm: NetworkSwarmSchema.nullable(),
    stopGracePeriodSwarm: z.number().nullable(),
    endpointSpecSwarm: EndpointSpecSwarmSchema.nullable(),
    ulimitsSwarm: UlimitsSwarmSchema.nullable(),
    networkIds: z.array(z.string()).optional(),
    detachAetherMailerNetwork: z.boolean().optional(),
});
export const apiCreateMongo = createSchema.pick({
    name: true,
    appName: true,
    dockerImage: true,
    environmentId: true,
    description: true,
    databaseUser: true,
    databasePassword: true,
    serverId: true,
    replicaSets: true,
});
export const apiFindOneMongo = z.object({
    mongoId: z.string().min(1),
});
export const apiChangeMongoStatus = createSchema
    .pick({
    mongoId: true,
    applicationStatus: true,
})
    .required();
export const apiSaveEnvironmentVariablesMongo = createSchema
    .pick({
    mongoId: true,
    env: true,
})
    .required();
export const apiSaveExternalPortMongo = createSchema
    .pick({
    mongoId: true,
    externalPort: true,
})
    .required();
export const apiDeployMongo = createSchema
    .pick({
    mongoId: true,
})
    .required();
export const apiUpdateMongo = createSchema
    .partial()
    .extend({
    mongoId: z.string().min(1),
    dockerImage: z.string().optional(),
    replicaSets: z.boolean().optional(),
})
    .omit({ serverId: true });
export const apiResetMongo = createSchema
    .pick({
    mongoId: true,
    appName: true,
})
    .required();
export const apiRebuildMongo = createSchema
    .pick({
    mongoId: true,
})
    .required();
