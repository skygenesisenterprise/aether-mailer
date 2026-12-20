import { relations } from "drizzle-orm";
import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { nanoid } from "nanoid";
import { z } from "zod";
import { ADDITIONAL_FLAG_ERROR, ADDITIONAL_FLAG_REGEX, } from "../validations/destination.js";
import { organization } from "./account.js";
import { backups } from "./backups.js";
import { objectStorageBucket } from "./object-storage.js";
export const destinations = pgTable("destination", {
    destinationId: text("destinationId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    name: text("name").notNull(),
    provider: text("provider"),
    accessKey: text("accessKey").notNull(),
    secretAccessKey: text("secretAccessKey").notNull(),
    bucket: text("bucket").notNull(),
    region: text("region").notNull(),
    endpoint: text("endpoint").notNull(),
    // Backups reference an Object Storage bucket instead of owning the S3
    // connection. Kept nullable so pre-existing destinations created before the
    // Object Storage layer keep working untouched.
    objectStorageBucketId: text("objectStorageBucketId").references(() => objectStorageBucket.objectStorageBucketId, { onDelete: "set null" }),
    additionalFlags: text("additionalFlags").array(),
    organizationId: text("organizationId")
        .notNull()
        .references(() => organization.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
});
export const destinationsRelations = relations(destinations, ({ many, one }) => ({
    backups: many(backups),
    objectStorageBucket: one(objectStorageBucket, {
        fields: [destinations.objectStorageBucketId],
        references: [objectStorageBucket.objectStorageBucketId],
    }),
    organization: one(organization, {
        fields: [destinations.organizationId],
        references: [organization.id],
    }),
}));
const createSchema = createInsertSchema(destinations, {
    destinationId: z.string(),
    name: z.string().min(1),
    provider: z.string(),
    accessKey: z.string(),
    bucket: z.string(),
    endpoint: z.string(),
    secretAccessKey: z.string(),
    region: z.string(),
    additionalFlags: z
        .array(z.string().regex(ADDITIONAL_FLAG_REGEX, ADDITIONAL_FLAG_ERROR))
        .default([]),
});
export const apiCreateDestination = createSchema
    .pick({
    name: true,
    provider: true,
    accessKey: true,
    bucket: true,
    region: true,
    endpoint: true,
    secretAccessKey: true,
    additionalFlags: true,
})
    .required()
    .extend({
    serverId: z.string().optional(),
    objectStorageBucketId: z.string().optional(),
});
export const apiFindOneDestination = z.object({
    destinationId: z.string().min(1),
});
export const apiRemoveDestination = createSchema
    .pick({
    destinationId: true,
})
    .required();
export const apiUpdateDestination = createSchema
    .pick({
    name: true,
    accessKey: true,
    bucket: true,
    region: true,
    endpoint: true,
    secretAccessKey: true,
    destinationId: true,
    provider: true,
    additionalFlags: true,
})
    .required()
    .extend({
    serverId: z.string().optional(),
    objectStorageBucketId: z.string().optional(),
});
