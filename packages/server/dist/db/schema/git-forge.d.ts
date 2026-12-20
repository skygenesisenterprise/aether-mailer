import { z } from "zod";
/**
 * Credentials of a forge that has no setup flow of its own.
 *
 * GitHub, GitLab, Bitbucket Cloud and Gitea each keep their own table because
 * each has a different OAuth/App flow. The forges added by issue #165 share one
 * normalized table instead of one table per vendor: an operator-managed URL, a
 * namespace (organization, project, collection), an auth mode and the secrets
 * that mode needs. Adding a forge is then a value plus an adapter, not a new
 * table.
 *
 * Fields are stored as plain text, never logged. `text` columns are intentional:
 * an access token, an HTTP password and a PAT never leave the server, and the
 * API layer strips them before a response reaches the dashboard.
 */
export declare const gitForgeConnection: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "git_forge_connection";
    schema: undefined;
    columns: {
        gitForgeConnectionId: import("drizzle-orm/pg-core").PgColumn<{
            name: "gitForgeConnectionId";
            tableName: "git_forge_connection";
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
        gitProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "gitProviderId";
            tableName: "git_forge_connection";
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
        baseUrl: import("drizzle-orm/pg-core").PgColumn<{
            name: "baseUrl";
            tableName: "git_forge_connection";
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
        internalUrl: import("drizzle-orm/pg-core").PgColumn<{
            name: "internalUrl";
            tableName: "git_forge_connection";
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
        namespace: import("drizzle-orm/pg-core").PgColumn<{
            name: "namespace";
            tableName: "git_forge_connection";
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
        region: import("drizzle-orm/pg-core").PgColumn<{
            name: "region";
            tableName: "git_forge_connection";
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
        project: import("drizzle-orm/pg-core").PgColumn<{
            name: "project";
            tableName: "git_forge_connection";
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
        location: import("drizzle-orm/pg-core").PgColumn<{
            name: "location";
            tableName: "git_forge_connection";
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
        authMode: import("drizzle-orm/pg-core").PgColumn<{
            name: "authMode";
            tableName: "git_forge_connection";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        username: import("drizzle-orm/pg-core").PgColumn<{
            name: "username";
            tableName: "git_forge_connection";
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
        email: import("drizzle-orm/pg-core").PgColumn<{
            name: "email";
            tableName: "git_forge_connection";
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
        accessToken: import("drizzle-orm/pg-core").PgColumn<{
            name: "accessToken";
            tableName: "git_forge_connection";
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
        refreshToken: import("drizzle-orm/pg-core").PgColumn<{
            name: "refreshToken";
            tableName: "git_forge_connection";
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
        clientSecret: import("drizzle-orm/pg-core").PgColumn<{
            name: "clientSecret";
            tableName: "git_forge_connection";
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
        expiresAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "expiresAt";
            tableName: "git_forge_connection";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        lastAuthenticatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "lastAuthenticatedAt";
            tableName: "git_forge_connection";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: false;
            hasDefault: false;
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
export declare const gitForgeConnectionRelations: import("drizzle-orm").Relations<"git_forge_connection", {
    gitProvider: import("drizzle-orm").One<"git_provider", true>;
}>;
/** Auth modes a normalized forge connection accepts. */
export declare const gitForgeAuthModes: readonly ["token", "pat", "oauth", "app-password", "iam"];
export type GitForgeAuthMode = (typeof gitForgeAuthModes)[number];
export declare const apiCreateGitForgeConnection: z.ZodObject<{
    name: z.ZodString;
    baseUrl: z.ZodOptional<z.ZodString>;
    internalUrl: z.ZodOptional<z.ZodString>;
    namespace: z.ZodOptional<z.ZodString>;
    region: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodString>;
    location: z.ZodOptional<z.ZodString>;
    authMode: z.ZodDefault<z.ZodEnum<{
        "app-password": "app-password";
        iam: "iam";
        oauth: "oauth";
        pat: "pat";
        token: "token";
    }>>;
    username: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodString>;
    accessToken: z.ZodOptional<z.ZodString>;
    refreshToken: z.ZodOptional<z.ZodString>;
    clientSecret: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiFindOneGitForgeConnection: z.ZodObject<{
    gitForgeConnectionId: z.ZodString;
}, z.core.$strip>;
export declare const apiUpdateGitForgeConnection: z.ZodObject<{
    baseUrl: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    internalUrl: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    namespace: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    region: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    project: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    location: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    authMode: z.ZodOptional<z.ZodDefault<z.ZodEnum<{
        "app-password": "app-password";
        iam: "iam";
        oauth: "oauth";
        pat: "pat";
        token: "token";
    }>>>;
    username: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    email: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    accessToken: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    refreshToken: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    clientSecret: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    gitForgeConnectionId: z.ZodString;
    name: z.ZodString;
}, z.core.$strip>;
