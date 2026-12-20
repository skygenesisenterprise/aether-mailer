import { relations } from "drizzle-orm";
import { boolean, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { nanoid } from "nanoid";
import { z } from "zod";
import { organization } from "./account.js";
import { applications } from "./application.js";
import { compose } from "./compose.js";
import { deployments } from "./deployment.js";
import { server } from "./server.js";
import { generateAppName } from "./utils.js";
export const shellTypes = pgEnum("shellType", ["bash", "sh"]);
export const scheduleType = pgEnum("scheduleType", [
    "application",
    "compose",
    "server",
    "aether-mailer-server",
]);
export const schedules = pgTable("schedule", {
    scheduleId: text("scheduleId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    name: text("name").notNull(),
    description: text("description"),
    cronExpression: text("cronExpression").notNull(),
    appName: text("appName")
        .notNull()
        .$defaultFn(() => generateAppName("schedule")),
    serviceName: text("serviceName"),
    shellType: shellTypes("shellType").notNull().default("bash"),
    scheduleType: scheduleType("scheduleType").notNull().default("application"),
    command: text("command").notNull(),
    script: text("script"),
    applicationId: text("applicationId").references(() => applications.applicationId, {
        onDelete: "cascade",
    }),
    composeId: text("composeId").references(() => compose.composeId, {
        onDelete: "cascade",
    }),
    serverId: text("serverId").references(() => server.serverId, {
        onDelete: "cascade",
    }),
    organizationId: text("organizationId").references(() => organization.id, {
        onDelete: "cascade",
    }),
    enabled: boolean("enabled").notNull().default(true),
    timezone: text("timezone"),
    createdAt: text("createdAt")
        .notNull()
        .$defaultFn(() => new Date().toISOString()),
});
export const schedulesRelations = relations(schedules, ({ one, many }) => ({
    application: one(applications, {
        fields: [schedules.applicationId],
        references: [applications.applicationId],
    }),
    compose: one(compose, {
        fields: [schedules.composeId],
        references: [compose.composeId],
    }),
    server: one(server, {
        fields: [schedules.serverId],
        references: [server.serverId],
    }),
    organization: one(organization, {
        fields: [schedules.organizationId],
        references: [organization.id],
    }),
    deployments: many(deployments),
}));
export const createScheduleSchema = createInsertSchema(schedules, {
    scheduleType: z.enum(["application", "compose", "server", "aether-mailer-server"]),
});
export const updateScheduleSchema = createScheduleSchema.extend({
    scheduleId: z.string().min(1),
});
