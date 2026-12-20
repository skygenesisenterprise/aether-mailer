import { type apiCreateObjectStorageProvider, type ObjectStorageCategory, type ObjectStorageConfig, type ObjectStorageProviderType, objectStorageBucket, objectStorageProvider } from "../db/schema/index.js";
import type { z } from "zod";
export type ObjectStorageProvider = typeof objectStorageProvider.$inferSelect;
export type ObjectStorageBucket = typeof objectStorageBucket.$inferSelect;
export declare const OBJECT_STORAGE_SECRET_MASK = "********";
export interface ObjectStorageProviderMeta {
    providerType: ObjectStorageProviderType;
    category: ObjectStorageCategory;
    label: string;
    /** Endpoint users should start from; they can always override it. */
    endpointTemplate: string;
    defaultRegion: string;
    pathStyle: boolean;
    rcloneProvider: string;
    docsUrl?: string;
}
/**
 * Presets per provider. S3 is the common denominator, so the only thing that
 * really varies is the endpoint, a few path-style/TLS expectations, and the
 * rclone provider key used for connection testing.
 */
export declare const OBJECT_STORAGE_PROVIDER_META: Record<ObjectStorageProviderType, ObjectStorageProviderMeta>;
export declare const listObjectStorageDescriptors: () => ObjectStorageProviderMeta[];
export declare const maskObjectStorageConfig: (config: ObjectStorageConfig) => ObjectStorageConfig;
export declare const mergeObjectStorageConfig: (incoming: ObjectStorageConfig, existing: ObjectStorageConfig) => ObjectStorageConfig;
export declare const createObjectStorageProvider: (input: z.infer<typeof apiCreateObjectStorageProvider>, organizationId: string) => Promise<{
    category: "external" | "internal" | "self-hosted";
    config: {
        endpoint: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
        pathStyle: boolean;
        allowInsecureTls: boolean;
        additionalFlags: string[];
        rootPath?: string | undefined;
    };
    createdAt: string;
    name: string;
    objectStorageProviderId: string;
    organizationId: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
}>;
export declare const findObjectStorageProviderById: (objectStorageProviderId: string) => Promise<{
    category: "external" | "internal" | "self-hosted";
    config: {
        endpoint: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
        pathStyle: boolean;
        allowInsecureTls: boolean;
        additionalFlags: string[];
        rootPath?: string | undefined;
    };
    createdAt: string;
    name: string;
    objectStorageProviderId: string;
    organizationId: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
}>;
export declare const findObjectStorageProviderInOrganization: (objectStorageProviderId: string, organizationId: string) => Promise<{
    category: "external" | "internal" | "self-hosted";
    config: {
        endpoint: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
        pathStyle: boolean;
        allowInsecureTls: boolean;
        additionalFlags: string[];
        rootPath?: string | undefined;
    };
    createdAt: string;
    name: string;
    objectStorageProviderId: string;
    organizationId: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
}>;
/**
 * The organization's first-party storage provider, if it created one. Mirrors
 * `findInternalDnsProvider`: the internal provider is never created implicitly.
 */
export declare const findInternalObjectStorageProvider: (organizationId: string) => Promise<{
    category: "external" | "internal" | "self-hosted";
    config: {
        endpoint: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
        pathStyle: boolean;
        allowInsecureTls: boolean;
        additionalFlags: string[];
        rootPath?: string | undefined;
    };
    createdAt: string;
    name: string;
    objectStorageProviderId: string;
    organizationId: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
} | undefined>;
export declare const findObjectStorageProvidersByOrganizationId: (organizationId: string) => Promise<{
    category: "external" | "internal" | "self-hosted";
    config: {
        endpoint: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
        pathStyle: boolean;
        allowInsecureTls: boolean;
        additionalFlags: string[];
        rootPath?: string | undefined;
    };
    createdAt: string;
    name: string;
    objectStorageProviderId: string;
    organizationId: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
}[]>;
export declare const updateObjectStorageProvider: (objectStorageProviderId: string, input: Pick<z.infer<typeof apiCreateObjectStorageProvider>, "name" | "providerType" | "category" | "config">) => Promise<{
    objectStorageProviderId: string;
    name: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
    category: "external" | "internal" | "self-hosted";
    config: {
        endpoint: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
        pathStyle: boolean;
        allowInsecureTls: boolean;
        additionalFlags: string[];
        rootPath?: string | undefined;
    };
    organizationId: string;
    createdAt: string;
}>;
export declare const removeObjectStorageProvider: (objectStorageProviderId: string) => Promise<{
    category: "external" | "internal" | "self-hosted";
    config: {
        endpoint: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
        pathStyle: boolean;
        allowInsecureTls: boolean;
        additionalFlags: string[];
        rootPath?: string | undefined;
    };
    createdAt: string;
    name: string;
    objectStorageProviderId: string;
    organizationId: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "aether-mailer-internal" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
}>;
export declare const createObjectStorageBucket: (input: Omit<typeof objectStorageBucket.$inferInsert, "objectStorageBucketId" | "organizationId" | "createdAt">, organizationId: string) => Promise<{
    bucket: string;
    createdAt: string;
    endpoint: string;
    lifecycle: import("../db/index.js").ObjectStorageLifecycleRule[];
    name: string;
    objectStorageBucketId: string;
    objectStorageProviderId: string;
    organizationId: string;
    region: string;
    versioning: boolean;
}>;
export declare const findObjectStorageBucketById: (objectStorageBucketId: string) => Promise<{
    bucket: string;
    createdAt: string;
    endpoint: string;
    lifecycle: import("../db/index.js").ObjectStorageLifecycleRule[];
    name: string;
    objectStorageBucketId: string;
    objectStorageProviderId: string;
    organizationId: string;
    region: string;
    versioning: boolean;
}>;
export declare const findObjectStorageBucketInOrganization: (objectStorageBucketId: string, organizationId: string) => Promise<{
    bucket: string;
    createdAt: string;
    endpoint: string;
    lifecycle: import("../db/index.js").ObjectStorageLifecycleRule[];
    name: string;
    objectStorageBucketId: string;
    objectStorageProviderId: string;
    organizationId: string;
    region: string;
    versioning: boolean;
}>;
export declare const findObjectStorageBucketsByOrganizationId: (organizationId: string, bucketId?: string) => Promise<{
    bucket: string;
    createdAt: string;
    endpoint: string;
    lifecycle: import("../db/index.js").ObjectStorageLifecycleRule[];
    name: string;
    objectStorageBucketId: string;
    objectStorageProviderId: string;
    organizationId: string;
    region: string;
    versioning: boolean;
}[]>;
export declare const findObjectStorageBucketsByProviderId: (objectStorageProviderId: string) => Promise<{
    bucket: string;
    createdAt: string;
    endpoint: string;
    lifecycle: import("../db/index.js").ObjectStorageLifecycleRule[];
    name: string;
    objectStorageBucketId: string;
    objectStorageProviderId: string;
    organizationId: string;
    region: string;
    versioning: boolean;
}[]>;
export declare const updateObjectStorageBucket: (objectStorageBucketId: string, data: Partial<typeof objectStorageBucket.$inferInsert>) => Promise<{
    objectStorageBucketId: string;
    objectStorageProviderId: string;
    name: string;
    bucket: string;
    region: string;
    endpoint: string;
    versioning: boolean;
    lifecycle: import("../db/index.js").ObjectStorageLifecycleRule[];
    organizationId: string;
    createdAt: string;
}>;
export declare const removeObjectStorageBucket: (objectStorageBucketId: string) => Promise<{
    bucket: string;
    createdAt: string;
    endpoint: string;
    lifecycle: import("../db/index.js").ObjectStorageLifecycleRule[];
    name: string;
    objectStorageBucketId: string;
    objectStorageProviderId: string;
    organizationId: string;
    region: string;
    versioning: boolean;
}>;
interface RcloneConnectionInput {
    providerType: ObjectStorageProviderType;
    config: ObjectStorageConfig;
    bucket?: string;
    serverId?: string;
}
/**
 * Validates an S3-compatible connection with rclone. Passing a bucket lists its
 * objects; without one it lists buckets, which is enough to prove the
 * credentials and endpoint work.
 */
/**
 * Root directory backing the first-party internal provider. Providers may
 * override it, otherwise it lives under the Aether Mailer config path so it survives
 * restarts and can itself be backed up.
 */
export declare const internalObjectStorageRoot: (rootPath?: string) => string;
export declare const testObjectStorageConnection: ({ providerType, config, bucket, serverId, }: RcloneConnectionInput) => Promise<void>;
export interface ObjectStorageHealth {
    status: "connected" | "degraded" | "unreachable" | "misconfigured";
    checkedAt: string;
    latencyMs: number | null;
    message?: string;
    bucketCount?: number;
}
/**
 * Probes a provider's endpoint and reports its health. Reuses the same rclone
 * call as a real backup, so "connected" means the provider is usable.
 */
export declare const getObjectStorageProviderHealth: (provider: Pick<ObjectStorageProvider, "providerType" | "config">, serverId?: string) => Promise<ObjectStorageHealth>;
/**
 * Resolves the full S3 connection behind a bucket. This is the seam backups
 * (and, later, applications) use: they reference a bucket and never touch the
 * provider's credentials directly.
 */
/**
 * How many backup destinations reference each bucket. Surfaces "usage/status"
 * in the Console without a separate metrics store.
 */
export declare const getObjectStorageBucketUsage: (organizationId: string) => Promise<Record<string, number>>;
export declare const resolveObjectStorageConnection: (objectStorageBucketId: string, organizationId: string) => Promise<{
    backend: "local";
    bucketId: string;
    bucket: string;
    rootPath: string;
    path: string;
    region: string;
    endpoint: string;
    providerType: "aether-mailer-internal";
    pathStyle: boolean;
    allowInsecureTls: boolean;
    additionalFlags: string[];
    accessKey: string;
    secretAccessKey: string;
} | {
    rootPath?: undefined;
    path?: undefined;
    backend: "s3";
    bucketId: string;
    bucket: string;
    region: string;
    endpoint: string;
    providerType: "aws" | "backblaze" | "ceph" | "cloudflare-r2" | "digitalocean" | "garage" | "idrive" | "linode" | "minio" | "ovh" | "rustfs" | "s3-compatible" | "scaleway" | "seaweedfs" | "storj" | "wasabi";
    pathStyle: boolean;
    allowInsecureTls: boolean;
    additionalFlags: string[];
    accessKey: string;
    secretAccessKey: string;
}>;
/**
 * Materializes (or reuses) the backup destination that consumes an Object
 * Storage bucket. Backups keep storing a `destinationId`, while the Console
 * only has to configure the bucket once.
 */
export declare const createDestinationFromObjectStorageBucket: (objectStorageBucketId: string, organizationId: string) => Promise<{
    accessKey: string;
    additionalFlags: string[] | null;
    bucket: string;
    createdAt: Date;
    destinationId: string;
    endpoint: string;
    name: string;
    objectStorageBucketId: string | null;
    organizationId: string;
    provider: string | null;
    region: string;
    secretAccessKey: string;
}>;
export {};
