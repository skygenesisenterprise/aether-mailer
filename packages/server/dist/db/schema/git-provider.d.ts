import { z } from "zod";
/**
 * Provider types a connection can be made with.
 *
 * The list lives in the provider contract (`utils/providers/types`) and is only
 * borrowed here, so the database enum and the adapter registry can never drift:
 * a provider the enum does not know cannot be connected, and a provider the
 * registry does not know cannot be reached through the generic procedures.
 */
export declare const gitProviderType: import("drizzle-orm/pg-core").PgEnum<["github", "gitlab", "bitbucket", "gitea", "forgejo", "codeberg", "azuredevops", "bitbucketdatacenter", "gerrit", "codecommit", "securesourcemanager"]>;
export declare const gitProvider: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "git_provider";
    schema: undefined;
    columns: {
        gitProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "gitProviderId";
            tableName: "git_provider";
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
            tableName: "git_provider";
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
        providerType: import("drizzle-orm/pg-core").PgColumn<{
            name: "providerType";
            tableName: "git_provider";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "azuredevops" | "bitbucket" | "bitbucketdatacenter" | "codeberg" | "codecommit" | "forgejo" | "gerrit" | "gitea" | "github" | "gitlab" | "securesourcemanager";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["github", "gitlab", "bitbucket", "gitea", "forgejo", "codeberg", "azuredevops", "bitbucketdatacenter", "gerrit", "codecommit", "securesourcemanager"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "git_provider";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "git_provider";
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
        userId: import("drizzle-orm/pg-core").PgColumn<{
            name: "userId";
            tableName: "git_provider";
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
        sharedWithOrganization: import("drizzle-orm/pg-core").PgColumn<{
            name: "sharedWithOrganization";
            tableName: "git_provider";
            dataType: "boolean";
            columnType: "PgBoolean";
            data: boolean;
            driverParam: boolean;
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
        sharedWithInstance: import("drizzle-orm/pg-core").PgColumn<{
            name: "sharedWithInstance";
            tableName: "git_provider";
            dataType: "boolean";
            columnType: "PgBoolean";
            data: boolean;
            driverParam: boolean;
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
export declare const gitProviderRelations: import("drizzle-orm").Relations<"git_provider", {
    github: import("drizzle-orm").One<"github", true>;
    gitlab: import("drizzle-orm").One<"gitlab", true>;
    bitbucket: import("drizzle-orm").One<"bitbucket", true>;
    gitea: import("drizzle-orm").One<"gitea", true>;
    forge: import("drizzle-orm").One<"git_forge_connection", true>;
    organization: import("drizzle-orm").One<"organization", true>;
    user: import("drizzle-orm").One<"user", true>;
}>;
export declare const apiRemoveGitProvider: z.ZodObject<{
    gitProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiToggleShareGitProvider: z.ZodObject<{
    gitProviderId: z.ZodString;
    sharedWithOrganization: z.ZodOptional<z.ZodBoolean>;
    sharedWithInstance: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const apiFindOneGitProvider: z.ZodObject<{
    gitProviderId: z.ZodString;
}, z.core.$strip>;
/**
 * Repository reference accepted by the provider contract.
 *
 * `fullName` is the form shown in the UI (`owner/name`); providers that address
 * sub-resources by numeric id also accept `id`.
 */
export declare const apiGitProviderRepositoryRef: z.ZodObject<{
    fullName: z.ZodOptional<z.ZodString>;
    owner: z.ZodOptional<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
    id: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiListGitProviderRepositories: z.ZodObject<{
    gitProviderId: z.ZodString;
    limit: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const apiSearchGitProviderRepositories: z.ZodObject<{
    gitProviderId: z.ZodString;
    limit: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    q: z.ZodString;
}, z.core.$strip>;
export declare const apiListGitProviderBranches: z.ZodObject<{
    gitProviderId: z.ZodString;
    repository: z.ZodObject<{
        fullName: z.ZodOptional<z.ZodString>;
        owner: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        id: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const apiGetGitProviderCommit: z.ZodObject<{
    gitProviderId: z.ZodString;
    repository: z.ZodObject<{
        fullName: z.ZodOptional<z.ZodString>;
        owner: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        id: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    ref: z.ZodString;
}, z.core.$strip>;
/**
 * Tags of a repository.
 *
 * The input is identical to the branches one (provider + repository), so the
 * two queries stay interchangeable for the ref selector.
 */
export declare const apiListGitProviderTags: z.ZodObject<{
    gitProviderId: z.ZodString;
    repository: z.ZodObject<{
        fullName: z.ZodOptional<z.ZodString>;
        owner: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        id: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
