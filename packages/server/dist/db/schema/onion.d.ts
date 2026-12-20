import { z } from "zod";
/**
 * Tor Onion Service schema.
 *
 * A managed Onion Service publishes one service of a Docker Compose project on
 * a v3 `.onion` address. It is deliberately **not** a domain record: an onion
 * address is derived from the service's own ed25519 identity, so it lives in its
 * own table and is never routed through Traefik or the DNS provider model.
 *
 * Security rules baked into this model:
 *
 * - The private identity is never stored in a database column, a log line, an
 *   API response or the UI. Only the public `.onion` address and the path of the
 *   protected storage that holds the key material are persisted here.
 * - `identityPath` points inside the instance configuration tree (`paths().
 *   ONION_PATH`), which is the same protected volume as the Traefik
 *   configuration and the certificates, so backups treat it like any other
 *   secret-bearing directory.
 * - Deleting an Onion Service always removes the managed runtime and the
 *   generated Tor configuration; identity data is only removed when the caller
 *   explicitly asks for it (`apiDeleteOnionService.deleteIdentity`).
 */
/** Lifecycle state of a managed Onion Service, as shown in the dashboard. */
export declare const onionServiceStatus: import("drizzle-orm/pg-core").PgEnum<["idle", "deploying", "running", "stopped", "error"]>;
/**
 * Compose service names are used verbatim in a `torrc` directive and in the
 * generated Docker command, so they are restricted to the Docker Compose
 * charset. Anything with a shell metacharacter is rejected before it reaches
 * a command line.
 */
export declare const ONION_SERVICE_NAME_REGEX: RegExp;
export declare const ONION_SERVICE_NAME_MESSAGE = "Service name must start with a letter or digit and only contain letters, digits, dots, dashes and underscores";
/** Lowest accepted port; privileged ports stay valid but must be explicit. */
export declare const ONION_PORT_MIN = 1;
export declare const ONION_PORT_MAX = 65535;
export declare const ONION_VIRTUAL_PORT_DEFAULT = 80;
export declare const onionServices: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "onionService";
    schema: undefined;
    columns: {
        onionServiceId: import("drizzle-orm/pg-core").PgColumn<{
            name: "onionServiceId";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        name: import("drizzle-orm/pg-core").PgColumn<{
            name: "name";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        composeId: import("drizzle-orm/pg-core").PgColumn<{
            name: "composeId";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        serviceName: import("drizzle-orm/pg-core").PgColumn<{
            name: "serviceName";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        targetPort: import("drizzle-orm/pg-core").PgColumn<{
            name: "targetPort";
            tableName: "onionService";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        virtualPort: import("drizzle-orm/pg-core").PgColumn<{
            name: "virtualPort";
            tableName: "onionService";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        onionAddress: import("drizzle-orm/pg-core").PgColumn<{
            name: "onionAddress";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        identityPath: import("drizzle-orm/pg-core").PgColumn<{
            name: "identityPath";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        status: import("drizzle-orm/pg-core").PgColumn<{
            name: "status";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "deploying" | "error" | "idle" | "running" | "stopped";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["idle", "deploying", "running", "stopped", "error"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        lastError: import("drizzle-orm/pg-core").PgColumn<{
            name: "lastError";
            tableName: "onionService";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "onionService";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        updatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "updatedAt";
            tableName: "onionService";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
export declare const onionServicesRelations: import("drizzle-orm").Relations<"onionService", {
    compose: import("drizzle-orm").One<"compose", true>;
}>;
export declare const apiCreateOnionService: z.ZodObject<{
    composeId: z.ZodNonOptional<z.ZodString>;
    name: z.ZodNonOptional<z.ZodString>;
    serviceName: z.ZodNonOptional<z.ZodString>;
    targetPort: z.ZodNonOptional<z.ZodNumber>;
    virtualPort: z.ZodOptional<z.ZodOptional<z.ZodNumber>>;
}, z.core.$strip>;
export declare const apiFindOnionService: z.ZodObject<{
    onionServiceId: z.ZodString;
}, z.core.$strip>;
export declare const apiFindOnionServicesByCompose: z.ZodObject<{
    composeId: z.ZodString;
}, z.core.$strip>;
export declare const apiUpdateOnionService: z.ZodObject<{
    onionServiceId: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    serviceName: z.ZodOptional<z.ZodString>;
    targetPort: z.ZodOptional<z.ZodNumber>;
    virtualPort: z.ZodOptional<z.ZodOptional<z.ZodOptional<z.ZodNumber>>>;
}, z.core.$strip>;
export declare const apiDeleteOnionService: z.ZodObject<{
    onionServiceId: z.ZodString;
    deleteIdentity: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export type OnionService = typeof onionServices.$inferSelect;
export type NewOnionService = typeof onionServices.$inferInsert;
export type OnionServiceStatus = (typeof onionServiceStatus.enumValues)[number];
