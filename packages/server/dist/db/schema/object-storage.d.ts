import { z } from "zod";
/**
 * Every object-storage provider Aether Mailer can talk to.
 *
 * Aether Mailer speaks S3, so a "provider" is above all a preset (endpoint, region,
 * path-style, TLS expectations) over the same protocol. Managed object-storage
 * services and self-hosted S3-compatible stores sit behind a single adapter,
 * which is what lets a bucket be attached to backups or, later, to an
 * application without either caring which vendor is behind it.
 */
export declare const objectStorageProviderTypes: readonly ["aws", "cloudflare-r2", "scaleway", "wasabi", "digitalocean", "backblaze", "ovh", "linode", "storj", "idrive", "minio", "rustfs", "ceph", "seaweedfs", "garage", "s3-compatible", "aether-mailer-internal"];
export type ObjectStorageProviderType = (typeof objectStorageProviderTypes)[number];
export declare const objectStorageProviderType: import("drizzle-orm/pg-core").PgEnum<["aws", "cloudflare-r2", "scaleway", "wasabi", "digitalocean", "backblaze", "ovh", "linode", "storj", "idrive", "minio", "rustfs", "ceph", "seaweedfs", "garage", "s3-compatible", "aether-mailer-internal"]>;
export declare const objectStorageCategories: readonly ["external", "self-hosted", "internal"];
export type ObjectStorageCategory = (typeof objectStorageCategories)[number];
export declare const objectStorageCategory: import("drizzle-orm/pg-core").PgEnum<["external", "self-hosted", "internal"]>;
/**
 * Connection config shared by every provider. S3-compatible providers need an
 * endpoint and credentials; the first-party internal provider only needs a
 * storage root. Credentials are routed through `mask`/`merge` helpers so they
 * can be moved to a referenced secret store without touching callers.
 */
export declare const objectStorageConfigSchema: z.ZodObject<{
    endpoint: z.ZodDefault<z.ZodString>;
    region: z.ZodDefault<z.ZodString>;
    accessKeyId: z.ZodDefault<z.ZodString>;
    secretAccessKey: z.ZodDefault<z.ZodString>;
    pathStyle: z.ZodDefault<z.ZodBoolean>;
    allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
    additionalFlags: z.ZodDefault<z.ZodArray<z.ZodString>>;
    rootPath: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ObjectStorageConfig = z.infer<typeof objectStorageConfigSchema>;
export interface ObjectStorageLifecycleRule {
    prefix?: string;
    expireDays?: number;
}
/**
 * A configured connection to an object-storage endpoint. Providers are
 * org-scoped resources: a bucket references one, and credentials never leave
 * the server unmasked.
 */
export declare const objectStorageProvider: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "object_storage_provider";
    schema: undefined;
    columns: {
        objectStorageProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "objectStorageProviderId";
            tableName: "object_storage_provider";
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
            tableName: "object_storage_provider";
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
            tableName: "object_storage_provider";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["aws", "cloudflare-r2", "scaleway", "wasabi", "digitalocean", "backblaze", "ovh", "linode", "storj", "idrive", "minio", "rustfs", "ceph", "seaweedfs", "garage", "s3-compatible", "aether-mailer-internal"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        category: import("drizzle-orm/pg-core").PgColumn<{
            name: "category";
            tableName: "object_storage_provider";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "external" | "internal" | "self-hosted";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["external", "self-hosted", "internal"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        config: import("drizzle-orm/pg-core").PgColumn<{
            name: "config";
            tableName: "object_storage_provider";
            dataType: "json";
            columnType: "PgJsonb";
            data: {
                endpoint: string;
                region: string;
                accessKeyId: string;
                secretAccessKey: string;
                pathStyle: boolean;
                allowInsecureTls: boolean;
                additionalFlags: string[];
                rootPath?: string | undefined;
            };
            driverParam: unknown;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            $type: {
                endpoint: string;
                region: string;
                accessKeyId: string;
                secretAccessKey: string;
                pathStyle: boolean;
                allowInsecureTls: boolean;
                additionalFlags: string[];
                rootPath?: string | undefined;
            };
        }>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "object_storage_provider";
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
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "object_storage_provider";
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
    };
    dialect: 'pg';
}>;
/**
 * A bucket exposed by a provider. This is the resource backups (and later
 * applications) consume: they reference a bucket, not the raw S3 connection.
 */
export declare const objectStorageBucket: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "object_storage_bucket";
    schema: undefined;
    columns: {
        objectStorageBucketId: import("drizzle-orm/pg-core").PgColumn<{
            name: "objectStorageBucketId";
            tableName: "object_storage_bucket";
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
        objectStorageProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "objectStorageProviderId";
            tableName: "object_storage_bucket";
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
        name: import("drizzle-orm/pg-core").PgColumn<{
            name: "name";
            tableName: "object_storage_bucket";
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
        bucket: import("drizzle-orm/pg-core").PgColumn<{
            name: "bucket";
            tableName: "object_storage_bucket";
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
        region: import("drizzle-orm/pg-core").PgColumn<{
            name: "region";
            tableName: "object_storage_bucket";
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
        endpoint: import("drizzle-orm/pg-core").PgColumn<{
            name: "endpoint";
            tableName: "object_storage_bucket";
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
        versioning: import("drizzle-orm/pg-core").PgColumn<{
            name: "versioning";
            tableName: "object_storage_bucket";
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
        lifecycle: import("drizzle-orm/pg-core").PgColumn<{
            name: "lifecycle";
            tableName: "object_storage_bucket";
            dataType: "json";
            columnType: "PgJsonb";
            data: ObjectStorageLifecycleRule[];
            driverParam: unknown;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            $type: ObjectStorageLifecycleRule[];
        }>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "object_storage_bucket";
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
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "object_storage_bucket";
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
    };
    dialect: 'pg';
}>;
export declare const objectStorageProviderRelations: import("drizzle-orm").Relations<"object_storage_provider", {
    buckets: import("drizzle-orm").Many<"object_storage_bucket">;
}>;
export declare const objectStorageBucketRelations: import("drizzle-orm").Relations<"object_storage_bucket", {
    provider: import("drizzle-orm").One<"object_storage_provider", true>;
}>;
export declare const apiCreateObjectStorageProvider: z.ZodObject<{
    name: z.ZodString;
    providerType: z.ZodEnum<{
        aws: "aws";
        backblaze: "backblaze";
        ceph: "ceph";
        "cloudflare-r2": "cloudflare-r2";
        digitalocean: "digitalocean";
        garage: "garage";
        idrive: "idrive";
        linode: "linode";
        minio: "minio";
        "aether-mailer-internal": "aether-mailer-internal";
        ovh: "ovh";
        rustfs: "rustfs";
        "s3-compatible": "s3-compatible";
        scaleway: "scaleway";
        seaweedfs: "seaweedfs";
        storj: "storj";
        wasabi: "wasabi";
    }>;
    category: z.ZodEnum<{
        external: "external";
        internal: "internal";
        "self-hosted": "self-hosted";
    }>;
    config: z.ZodObject<{
        endpoint: z.ZodDefault<z.ZodString>;
        region: z.ZodDefault<z.ZodString>;
        accessKeyId: z.ZodDefault<z.ZodString>;
        secretAccessKey: z.ZodDefault<z.ZodString>;
        pathStyle: z.ZodDefault<z.ZodBoolean>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
        additionalFlags: z.ZodDefault<z.ZodArray<z.ZodString>>;
        rootPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    serverId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiUpdateObjectStorageProvider: z.ZodObject<{
    name: z.ZodString;
    providerType: z.ZodEnum<{
        aws: "aws";
        backblaze: "backblaze";
        ceph: "ceph";
        "cloudflare-r2": "cloudflare-r2";
        digitalocean: "digitalocean";
        garage: "garage";
        idrive: "idrive";
        linode: "linode";
        minio: "minio";
        "aether-mailer-internal": "aether-mailer-internal";
        ovh: "ovh";
        rustfs: "rustfs";
        "s3-compatible": "s3-compatible";
        scaleway: "scaleway";
        seaweedfs: "seaweedfs";
        storj: "storj";
        wasabi: "wasabi";
    }>;
    category: z.ZodEnum<{
        external: "external";
        internal: "internal";
        "self-hosted": "self-hosted";
    }>;
    config: z.ZodObject<{
        endpoint: z.ZodDefault<z.ZodString>;
        region: z.ZodDefault<z.ZodString>;
        accessKeyId: z.ZodDefault<z.ZodString>;
        secretAccessKey: z.ZodDefault<z.ZodString>;
        pathStyle: z.ZodDefault<z.ZodBoolean>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
        additionalFlags: z.ZodDefault<z.ZodArray<z.ZodString>>;
        rootPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    serverId: z.ZodOptional<z.ZodString>;
    objectStorageProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiFindOneObjectStorageProvider: z.ZodObject<{
    objectStorageProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiRemoveObjectStorageProvider: z.ZodObject<{
    objectStorageProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiTestObjectStorageProvider: z.ZodObject<{
    objectStorageProviderId: z.ZodOptional<z.ZodString>;
    providerType: z.ZodOptional<z.ZodEnum<{
        aws: "aws";
        backblaze: "backblaze";
        ceph: "ceph";
        "cloudflare-r2": "cloudflare-r2";
        digitalocean: "digitalocean";
        garage: "garage";
        idrive: "idrive";
        linode: "linode";
        minio: "minio";
        "aether-mailer-internal": "aether-mailer-internal";
        ovh: "ovh";
        rustfs: "rustfs";
        "s3-compatible": "s3-compatible";
        scaleway: "scaleway";
        seaweedfs: "seaweedfs";
        storj: "storj";
        wasabi: "wasabi";
    }>>;
    category: z.ZodOptional<z.ZodEnum<{
        external: "external";
        internal: "internal";
        "self-hosted": "self-hosted";
    }>>;
    config: z.ZodOptional<z.ZodObject<{
        endpoint: z.ZodDefault<z.ZodString>;
        region: z.ZodDefault<z.ZodString>;
        accessKeyId: z.ZodDefault<z.ZodString>;
        secretAccessKey: z.ZodDefault<z.ZodString>;
        pathStyle: z.ZodDefault<z.ZodBoolean>;
        allowInsecureTls: z.ZodDefault<z.ZodBoolean>;
        additionalFlags: z.ZodDefault<z.ZodArray<z.ZodString>>;
        rootPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    bucket: z.ZodOptional<z.ZodString>;
    serverId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiCreateObjectStorageBucket: z.ZodObject<{
    name: z.ZodString;
    objectStorageProviderId: z.ZodString;
    bucket: z.ZodString;
    region: z.ZodDefault<z.ZodString>;
    endpoint: z.ZodDefault<z.ZodString>;
    versioning: z.ZodDefault<z.ZodBoolean>;
    lifecycle: z.ZodDefault<z.ZodArray<z.ZodObject<{
        prefix: z.ZodOptional<z.ZodString>;
        expireDays: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const apiUpdateObjectStorageBucket: z.ZodObject<{
    name: z.ZodString;
    objectStorageProviderId: z.ZodString;
    bucket: z.ZodString;
    region: z.ZodDefault<z.ZodString>;
    endpoint: z.ZodDefault<z.ZodString>;
    versioning: z.ZodDefault<z.ZodBoolean>;
    lifecycle: z.ZodDefault<z.ZodArray<z.ZodObject<{
        prefix: z.ZodOptional<z.ZodString>;
        expireDays: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
    objectStorageBucketId: z.ZodString;
}, z.core.$strip>;
export declare const apiFindOneObjectStorageBucket: z.ZodObject<{
    objectStorageBucketId: z.ZodString;
}, z.core.$strip>;
export declare const apiRemoveObjectStorageBucket: z.ZodObject<{
    objectStorageBucketId: z.ZodString;
}, z.core.$strip>;
export declare const apiListObjectStorageBuckets: z.ZodObject<{
    objectStorageProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiTestObjectStorageBucket: z.ZodObject<{
    objectStorageBucketId: z.ZodString;
    serverId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/**
 * Backups reference a destination row. This materializes (or reuses) the
 * destination that consumes a given Object Storage bucket, so the backup layer
 * keeps working while the Console configures storage centrally.
 */
export declare const apiCreateDestinationFromObjectStorageBucket: z.ZodObject<{
    objectStorageBucketId: z.ZodString;
}, z.core.$strip>;
