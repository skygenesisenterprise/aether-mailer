import { z } from "zod";
/**
 * Container Registry.
 *
 * A registry is any endpoint that serves OCI artifacts, so the record is
 * provider-agnostic: `providerType` only supplies defaults (endpoint shape,
 * authentication transport, extra capabilities) and `registryUrl` is the OCI
 * endpoint itself. Credentials are either an inline fallback or, preferably, a
 * reference into the Secrets Manager so a registry record never has to hold a
 * raw secret.
 *
 * `registryType` predates the OCI redesign and is kept for compatibility; new
 * behaviour is derived from `providerType`.
 */
export declare const registryType: import("drizzle-orm/pg-core").PgEnum<["selfHosted", "cloud"]>;
export declare const registryProviderType: import("drizzle-orm/pg-core").PgEnum<["docker-hub", "ghcr", "gitlab", "ecr", "gar", "acr", "quay", "artifactory", "harbor", "zot", "distribution", "nexus", "generic-oci"]>;
export declare const registryAuthMethod: import("drizzle-orm/pg-core").PgEnum<["none", "basic", "token"]>;
export declare const registryCredentialSource: import("drizzle-orm/pg-core").PgEnum<["secret", "inline"]>;
export declare const registry: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "registry";
    schema: undefined;
    columns: {
        registryId: import("drizzle-orm/pg-core").PgColumn<{
            name: "registryId";
            tableName: "registry";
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
        registryName: import("drizzle-orm/pg-core").PgColumn<{
            name: "registryName";
            tableName: "registry";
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
            tableName: "registry";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "acr" | "artifactory" | "distribution" | "docker-hub" | "ecr" | "gar" | "generic-oci" | "ghcr" | "gitlab" | "harbor" | "nexus" | "quay" | "zot";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["docker-hub", "ghcr", "gitlab", "ecr", "gar", "acr", "quay", "artifactory", "harbor", "zot", "distribution", "nexus", "generic-oci"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        registryUrl: import("drizzle-orm/pg-core").PgColumn<{
            name: "registryUrl";
            tableName: "registry";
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
        namespace: import("drizzle-orm/pg-core").PgColumn<{
            name: "namespace";
            tableName: "registry";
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
        imagePrefix: import("drizzle-orm/pg-core").PgColumn<{
            name: "imagePrefix";
            tableName: "registry";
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
        authMethod: import("drizzle-orm/pg-core").PgColumn<{
            name: "authMethod";
            tableName: "registry";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "basic" | "none" | "token";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["none", "basic", "token"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        credentialSource: import("drizzle-orm/pg-core").PgColumn<{
            name: "credentialSource";
            tableName: "registry";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "inline" | "secret";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["secret", "inline"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        vaultSecretId: import("drizzle-orm/pg-core").PgColumn<{
            name: "vaultSecretId";
            tableName: "registry";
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
        username: import("drizzle-orm/pg-core").PgColumn<{
            name: "username";
            tableName: "registry";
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
        password: import("drizzle-orm/pg-core").PgColumn<{
            name: "password";
            tableName: "registry";
            dataType: "custom";
            columnType: "PgCustomColumn";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            pgColumnBuilderBrand: 'PgCustomColumnBuilderBrand';
        }>;
        allowAnonymous: import("drizzle-orm/pg-core").PgColumn<{
            name: "allowAnonymous";
            tableName: "registry";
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
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "registry";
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
        registryType: import("drizzle-orm/pg-core").PgColumn<{
            name: "selfHosted";
            tableName: "registry";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "cloud" | "selfHosted";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["selfHosted", "cloud"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "registry";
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
    };
    dialect: 'pg';
}>;
export declare const registryRelations: import("drizzle-orm").Relations<"registry", {
    applications: import("drizzle-orm").Many<"application">;
    buildApplications: import("drizzle-orm").Many<"application">;
    rollbackApplications: import("drizzle-orm").Many<"application">;
}>;
export declare const apiCreateRegistry: z.ZodObject<{
    registryName: z.ZodString;
    providerType: z.ZodDefault<z.ZodEnum<{
        acr: "acr";
        artifactory: "artifactory";
        distribution: "distribution";
        "docker-hub": "docker-hub";
        ecr: "ecr";
        gar: "gar";
        "generic-oci": "generic-oci";
        ghcr: "ghcr";
        gitlab: "gitlab";
        harbor: "harbor";
        nexus: "nexus";
        quay: "quay";
        zot: "zot";
    }>>;
    username: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    password: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    registryUrl: z.ZodString;
    namespace: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    imagePrefix: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    authMethod: z.ZodDefault<z.ZodEnum<{
        basic: "basic";
        none: "none";
        token: "token";
    }>>;
    credentialSource: z.ZodDefault<z.ZodEnum<{
        inline: "inline";
        secret: "secret";
    }>>;
    vaultSecretId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    allowAnonymous: z.ZodDefault<z.ZodBoolean>;
    registryType: z.ZodDefault<z.ZodEnum<{
        cloud: "cloud";
        selfHosted: "selfHosted";
    }>>;
    serverId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** Test a registry before it is saved: only the connection inputs are needed. */
export declare const apiTestRegistry: z.ZodObject<{
    registryName: z.ZodOptional<z.ZodString>;
    providerType: z.ZodDefault<z.ZodEnum<{
        acr: "acr";
        artifactory: "artifactory";
        distribution: "distribution";
        "docker-hub": "docker-hub";
        ecr: "ecr";
        gar: "gar";
        "generic-oci": "generic-oci";
        ghcr: "ghcr";
        gitlab: "gitlab";
        harbor: "harbor";
        nexus: "nexus";
        quay: "quay";
        zot: "zot";
    }>>;
    username: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    password: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    registryUrl: z.ZodString;
    namespace: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    authMethod: z.ZodDefault<z.ZodEnum<{
        basic: "basic";
        none: "none";
        token: "token";
    }>>;
    credentialSource: z.ZodDefault<z.ZodEnum<{
        inline: "inline";
        secret: "secret";
    }>>;
    vaultSecretId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    allowAnonymous: z.ZodDefault<z.ZodBoolean>;
    serverId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiTestRegistryById: z.ZodObject<{
    serverId: z.ZodOptional<z.ZodString>;
    registryId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/**
 * Tests a connection that may not exist yet.
 *
 * Every connection field is optional and falls back to the stored registry when
 * `registryId` is given, so a form that keeps credentials server-side can still
 * re-test what it is editing.
 */
export declare const apiTestRegistryConnection: z.ZodObject<{
    registryId: z.ZodOptional<z.ZodString>;
    providerType: z.ZodOptional<z.ZodEnum<{
        acr: "acr";
        artifactory: "artifactory";
        distribution: "distribution";
        "docker-hub": "docker-hub";
        ecr: "ecr";
        gar: "gar";
        "generic-oci": "generic-oci";
        ghcr: "ghcr";
        gitlab: "gitlab";
        harbor: "harbor";
        nexus: "nexus";
        quay: "quay";
        zot: "zot";
    }>>;
    registryUrl: z.ZodOptional<z.ZodString>;
    namespace: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    authMethod: z.ZodOptional<z.ZodEnum<{
        basic: "basic";
        none: "none";
        token: "token";
    }>>;
    credentialSource: z.ZodOptional<z.ZodEnum<{
        inline: "inline";
        secret: "secret";
    }>>;
    vaultSecretId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    username: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    password: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    allowAnonymous: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const apiRemoveRegistry: z.ZodObject<{
    registryId: z.ZodNonOptional<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export declare const apiFindOneRegistry: z.ZodObject<{
    registryId: z.ZodString;
}, z.core.$strip>;
export declare const apiUpdateRegistry: z.ZodObject<{
    registryId: z.ZodString;
    username: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    password: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    registryUrl: z.ZodOptional<z.ZodString>;
    namespace: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    authMethod: z.ZodOptional<z.ZodEnum<{
        basic: "basic";
        none: "none";
        token: "token";
    }>>;
    credentialSource: z.ZodOptional<z.ZodEnum<{
        inline: "inline";
        secret: "secret";
    }>>;
    vaultSecretId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    allowAnonymous: z.ZodOptional<z.ZodBoolean>;
    serverId: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    imagePrefix: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodNullable<z.ZodString>>>>>;
    organizationId: z.ZodOptional<z.ZodString>;
    providerType: z.ZodOptional<z.ZodOptional<z.ZodEnum<{
        acr: "acr";
        artifactory: "artifactory";
        distribution: "distribution";
        "docker-hub": "docker-hub";
        ecr: "ecr";
        gar: "gar";
        "generic-oci": "generic-oci";
        ghcr: "ghcr";
        gitlab: "gitlab";
        harbor: "harbor";
        nexus: "nexus";
        quay: "quay";
        zot: "zot";
    }>>>;
    registryName: z.ZodOptional<z.ZodString>;
    registryType: z.ZodOptional<z.ZodOptional<z.ZodEnum<{
        cloud: "cloud";
        selfHosted: "selfHosted";
    }>>>;
}, z.core.$strip>;
/** Repository / tag / manifest operations performed against a registry. */
export declare const apiRegistryRepository: z.ZodObject<{
    registryId: z.ZodString;
    repository: z.ZodString;
}, z.core.$strip>;
export declare const apiRegistryTag: z.ZodObject<{
    registryId: z.ZodString;
    repository: z.ZodString;
    tag: z.ZodString;
}, z.core.$strip>;
/**
 * A reference inside a repository: a tag, or a `sha256:` digest when immutability
 * matters — a deployment may pin either one.
 */
export declare const apiRegistryReference: z.ZodObject<{
    registryId: z.ZodString;
    repository: z.ZodString;
    reference: z.ZodString;
}, z.core.$strip>;
/** Removes the artifact a digest resolves to, as the OCI API requires. */
export declare const apiRegistryDeleteImage: z.ZodObject<{
    registryId: z.ZodString;
    repository: z.ZodString;
    digest: z.ZodString;
}, z.core.$strip>;
export declare const apiEnableSelfHostedRegistry: z.ZodObject<{
    password: z.ZodNonOptional<z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodNullable<z.ZodString>>>>>;
    registryUrl: z.ZodNonOptional<z.ZodOptional<z.ZodString>>;
    username: z.ZodNonOptional<z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodNullable<z.ZodString>>>>>;
}, z.core.$strip>;
