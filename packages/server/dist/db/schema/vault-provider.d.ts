import { z } from "zod";
export declare const vaultProviderType: import("drizzle-orm/pg-core").PgEnum<["hashicorp", "infisical", "aws", "aws-parameter-store", "doppler", "azure", "scaleway", "phase", "gcp", "oci", "onepassword", "vaultwarden", "kubernetes", "docker", "generic"]>;
export declare const hashicorpVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"hashicorp">;
    url: z.ZodString;
    token: z.ZodString;
    namespace: z.ZodOptional<z.ZodString>;
    mount: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export declare const infisicalVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"infisical">;
    siteUrl: z.ZodDefault<z.ZodString>;
    clientId: z.ZodString;
    clientSecret: z.ZodString;
    projectId: z.ZodString;
    environmentSlug: z.ZodString;
    secretPath: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export declare const awsVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"aws">;
    region: z.ZodString;
    accessKeyId: z.ZodString;
    secretAccessKey: z.ZodString;
    endpoint: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const awsParameterStoreVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"aws-parameter-store">;
    region: z.ZodString;
    accessKeyId: z.ZodString;
    secretAccessKey: z.ZodString;
    endpoint: z.ZodOptional<z.ZodString>;
    parameterPath: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const dopplerVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"doppler">;
    serviceToken: z.ZodString;
    project: z.ZodOptional<z.ZodString>;
    config: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const azureVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"azure">;
    vaultUri: z.ZodString;
    tenantId: z.ZodString;
    clientId: z.ZodString;
    clientSecret: z.ZodString;
}, z.core.$strip>;
export declare const scalewayVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"scaleway">;
    region: z.ZodDefault<z.ZodString>;
    projectId: z.ZodString;
    secretKey: z.ZodString;
    apiUrl: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export declare const phaseVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"phase">;
    token: z.ZodString;
    appId: z.ZodString;
    env: z.ZodString;
    path: z.ZodDefault<z.ZodString>;
    apiUrl: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export declare const gcpVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"gcp">;
    projectId: z.ZodString;
    clientEmail: z.ZodString;
    privateKey: z.ZodString;
}, z.core.$strip>;
export declare const ociVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"oci">;
    region: z.ZodString;
    tenancyId: z.ZodString;
    userId: z.ZodString;
    fingerprint: z.ZodString;
    privateKey: z.ZodString;
    compartmentId: z.ZodString;
}, z.core.$strip>;
export declare const onepasswordVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"onepassword">;
    connectUrl: z.ZodString;
    token: z.ZodString;
}, z.core.$strip>;
export declare const vaultwardenVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"vaultwarden">;
    identityUrl: z.ZodDefault<z.ZodString>;
    apiUrl: z.ZodDefault<z.ZodString>;
    clientId: z.ZodString;
    clientSecret: z.ZodString;
    organizationId: z.ZodString;
}, z.core.$strip>;
export declare const kubernetesVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"kubernetes">;
    apiUrl: z.ZodString;
    token: z.ZodString;
    namespace: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export declare const dockerVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"docker">;
    mountPath: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export declare const genericVaultConfigSchema: z.ZodObject<{
    providerType: z.ZodLiteral<"generic">;
    baseUrl: z.ZodString;
    token: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const vaultProviderConfigSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    providerType: z.ZodLiteral<"hashicorp">;
    url: z.ZodString;
    token: z.ZodString;
    namespace: z.ZodOptional<z.ZodString>;
    mount: z.ZodDefault<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"infisical">;
    siteUrl: z.ZodDefault<z.ZodString>;
    clientId: z.ZodString;
    clientSecret: z.ZodString;
    projectId: z.ZodString;
    environmentSlug: z.ZodString;
    secretPath: z.ZodDefault<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"aws">;
    region: z.ZodString;
    accessKeyId: z.ZodString;
    secretAccessKey: z.ZodString;
    endpoint: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"aws-parameter-store">;
    region: z.ZodString;
    accessKeyId: z.ZodString;
    secretAccessKey: z.ZodString;
    endpoint: z.ZodOptional<z.ZodString>;
    parameterPath: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"doppler">;
    serviceToken: z.ZodString;
    project: z.ZodOptional<z.ZodString>;
    config: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"azure">;
    vaultUri: z.ZodString;
    tenantId: z.ZodString;
    clientId: z.ZodString;
    clientSecret: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"scaleway">;
    region: z.ZodDefault<z.ZodString>;
    projectId: z.ZodString;
    secretKey: z.ZodString;
    apiUrl: z.ZodDefault<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"phase">;
    token: z.ZodString;
    appId: z.ZodString;
    env: z.ZodString;
    path: z.ZodDefault<z.ZodString>;
    apiUrl: z.ZodDefault<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"gcp">;
    projectId: z.ZodString;
    clientEmail: z.ZodString;
    privateKey: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"oci">;
    region: z.ZodString;
    tenancyId: z.ZodString;
    userId: z.ZodString;
    fingerprint: z.ZodString;
    privateKey: z.ZodString;
    compartmentId: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"onepassword">;
    connectUrl: z.ZodString;
    token: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"vaultwarden">;
    identityUrl: z.ZodDefault<z.ZodString>;
    apiUrl: z.ZodDefault<z.ZodString>;
    clientId: z.ZodString;
    clientSecret: z.ZodString;
    organizationId: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"kubernetes">;
    apiUrl: z.ZodString;
    token: z.ZodString;
    namespace: z.ZodDefault<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"docker">;
    mountPath: z.ZodDefault<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    providerType: z.ZodLiteral<"generic">;
    baseUrl: z.ZodString;
    token: z.ZodOptional<z.ZodString>;
}, z.core.$strip>], "providerType">;
export type VaultProviderConfig = z.infer<typeof vaultProviderConfigSchema>;
export declare const vaultProviderAssignmentSchema: z.ZodObject<{
    projectId: z.ZodString;
    environmentIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export type VaultProviderAssignment = z.infer<typeof vaultProviderAssignmentSchema>;
export declare const vaultProvider: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "vault_provider";
    schema: undefined;
    columns: {
        vaultProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "vaultProviderId";
            tableName: "vault_provider";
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
            tableName: "vault_provider";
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
            tableName: "vault_provider";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["hashicorp", "infisical", "aws", "aws-parameter-store", "doppler", "azure", "scaleway", "phase", "gcp", "oci", "onepassword", "vaultwarden", "kubernetes", "docker", "generic"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        config: import("drizzle-orm/pg-core").PgColumn<{
            name: "config";
            tableName: "vault_provider";
            dataType: "json";
            columnType: "PgJsonb";
            data: {
                providerType: "hashicorp";
                url: string;
                token: string;
                namespace?: string | undefined;
                mount: string;
            } | {
                providerType: "infisical";
                siteUrl: string;
                clientId: string;
                clientSecret: string;
                projectId: string;
                environmentSlug: string;
                secretPath: string;
            } | {
                providerType: "aws";
                region: string;
                accessKeyId: string;
                secretAccessKey: string;
                endpoint?: string | undefined;
            } | {
                providerType: "aws-parameter-store";
                region: string;
                accessKeyId: string;
                secretAccessKey: string;
                endpoint?: string | undefined;
                parameterPath?: string | undefined;
            } | {
                providerType: "doppler";
                serviceToken: string;
                project?: string | undefined;
                config?: string | undefined;
            } | {
                providerType: "azure";
                vaultUri: string;
                tenantId: string;
                clientId: string;
                clientSecret: string;
            } | {
                providerType: "scaleway";
                region: string;
                projectId: string;
                secretKey: string;
                apiUrl: string;
            } | {
                providerType: "phase";
                token: string;
                appId: string;
                env: string;
                path: string;
                apiUrl: string;
            } | {
                providerType: "gcp";
                projectId: string;
                clientEmail: string;
                privateKey: string;
            } | {
                providerType: "oci";
                region: string;
                tenancyId: string;
                userId: string;
                fingerprint: string;
                privateKey: string;
                compartmentId: string;
            } | {
                providerType: "onepassword";
                connectUrl: string;
                token: string;
            } | {
                providerType: "vaultwarden";
                identityUrl: string;
                apiUrl: string;
                clientId: string;
                clientSecret: string;
                organizationId: string;
            } | {
                providerType: "kubernetes";
                apiUrl: string;
                token: string;
                namespace: string;
            } | {
                providerType: "docker";
                mountPath: string;
            } | {
                providerType: "generic";
                baseUrl: string;
                token?: string | undefined;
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
                providerType: "hashicorp";
                url: string;
                token: string;
                namespace?: string | undefined;
                mount: string;
            } | {
                providerType: "infisical";
                siteUrl: string;
                clientId: string;
                clientSecret: string;
                projectId: string;
                environmentSlug: string;
                secretPath: string;
            } | {
                providerType: "aws";
                region: string;
                accessKeyId: string;
                secretAccessKey: string;
                endpoint?: string | undefined;
            } | {
                providerType: "aws-parameter-store";
                region: string;
                accessKeyId: string;
                secretAccessKey: string;
                endpoint?: string | undefined;
                parameterPath?: string | undefined;
            } | {
                providerType: "doppler";
                serviceToken: string;
                project?: string | undefined;
                config?: string | undefined;
            } | {
                providerType: "azure";
                vaultUri: string;
                tenantId: string;
                clientId: string;
                clientSecret: string;
            } | {
                providerType: "scaleway";
                region: string;
                projectId: string;
                secretKey: string;
                apiUrl: string;
            } | {
                providerType: "phase";
                token: string;
                appId: string;
                env: string;
                path: string;
                apiUrl: string;
            } | {
                providerType: "gcp";
                projectId: string;
                clientEmail: string;
                privateKey: string;
            } | {
                providerType: "oci";
                region: string;
                tenancyId: string;
                userId: string;
                fingerprint: string;
                privateKey: string;
                compartmentId: string;
            } | {
                providerType: "onepassword";
                connectUrl: string;
                token: string;
            } | {
                providerType: "vaultwarden";
                identityUrl: string;
                apiUrl: string;
                clientId: string;
                clientSecret: string;
                organizationId: string;
            } | {
                providerType: "kubernetes";
                apiUrl: string;
                token: string;
                namespace: string;
            } | {
                providerType: "docker";
                mountPath: string;
            } | {
                providerType: "generic";
                baseUrl: string;
                token?: string | undefined;
            };
        }>;
        assignments: import("drizzle-orm/pg-core").PgColumn<{
            name: "assignments";
            tableName: "vault_provider";
            dataType: "json";
            columnType: "PgJsonb";
            data: {
                projectId: string;
                environmentIds: string[];
            }[];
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
            $type: {
                projectId: string;
                environmentIds: string[];
            }[];
        }>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "vault_provider";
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
            tableName: "vault_provider";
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
export declare const apiCreateVaultProvider: z.ZodObject<{
    name: z.ZodString;
    config: z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"hashicorp">;
        url: z.ZodString;
        token: z.ZodString;
        namespace: z.ZodOptional<z.ZodString>;
        mount: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"infisical">;
        siteUrl: z.ZodDefault<z.ZodString>;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
        projectId: z.ZodString;
        environmentSlug: z.ZodString;
        secretPath: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aws">;
        region: z.ZodString;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
        endpoint: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aws-parameter-store">;
        region: z.ZodString;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
        endpoint: z.ZodOptional<z.ZodString>;
        parameterPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"doppler">;
        serviceToken: z.ZodString;
        project: z.ZodOptional<z.ZodString>;
        config: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"azure">;
        vaultUri: z.ZodString;
        tenantId: z.ZodString;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"scaleway">;
        region: z.ZodDefault<z.ZodString>;
        projectId: z.ZodString;
        secretKey: z.ZodString;
        apiUrl: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"phase">;
        token: z.ZodString;
        appId: z.ZodString;
        env: z.ZodString;
        path: z.ZodDefault<z.ZodString>;
        apiUrl: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"gcp">;
        projectId: z.ZodString;
        clientEmail: z.ZodString;
        privateKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"oci">;
        region: z.ZodString;
        tenancyId: z.ZodString;
        userId: z.ZodString;
        fingerprint: z.ZodString;
        privateKey: z.ZodString;
        compartmentId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"onepassword">;
        connectUrl: z.ZodString;
        token: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"vaultwarden">;
        identityUrl: z.ZodDefault<z.ZodString>;
        apiUrl: z.ZodDefault<z.ZodString>;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
        organizationId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"kubernetes">;
        apiUrl: z.ZodString;
        token: z.ZodString;
        namespace: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"docker">;
        mountPath: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"generic">;
        baseUrl: z.ZodString;
        token: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>], "providerType">;
    assignments: z.ZodArray<z.ZodObject<{
        projectId: z.ZodString;
        environmentIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const apiUpdateVaultProvider: z.ZodObject<{
    vaultProviderId: z.ZodString;
    name: z.ZodString;
    config: z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"hashicorp">;
        url: z.ZodString;
        token: z.ZodString;
        namespace: z.ZodOptional<z.ZodString>;
        mount: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"infisical">;
        siteUrl: z.ZodDefault<z.ZodString>;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
        projectId: z.ZodString;
        environmentSlug: z.ZodString;
        secretPath: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aws">;
        region: z.ZodString;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
        endpoint: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aws-parameter-store">;
        region: z.ZodString;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
        endpoint: z.ZodOptional<z.ZodString>;
        parameterPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"doppler">;
        serviceToken: z.ZodString;
        project: z.ZodOptional<z.ZodString>;
        config: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"azure">;
        vaultUri: z.ZodString;
        tenantId: z.ZodString;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"scaleway">;
        region: z.ZodDefault<z.ZodString>;
        projectId: z.ZodString;
        secretKey: z.ZodString;
        apiUrl: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"phase">;
        token: z.ZodString;
        appId: z.ZodString;
        env: z.ZodString;
        path: z.ZodDefault<z.ZodString>;
        apiUrl: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"gcp">;
        projectId: z.ZodString;
        clientEmail: z.ZodString;
        privateKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"oci">;
        region: z.ZodString;
        tenancyId: z.ZodString;
        userId: z.ZodString;
        fingerprint: z.ZodString;
        privateKey: z.ZodString;
        compartmentId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"onepassword">;
        connectUrl: z.ZodString;
        token: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"vaultwarden">;
        identityUrl: z.ZodDefault<z.ZodString>;
        apiUrl: z.ZodDefault<z.ZodString>;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
        organizationId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"kubernetes">;
        apiUrl: z.ZodString;
        token: z.ZodString;
        namespace: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"docker">;
        mountPath: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"generic">;
        baseUrl: z.ZodString;
        token: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>], "providerType">;
    assignments: z.ZodArray<z.ZodObject<{
        projectId: z.ZodString;
        environmentIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const apiFindOneVaultProvider: z.ZodObject<{
    vaultProviderId: z.ZodString;
}, z.core.$strip>;
/**
 * Secrets stored and managed directly by Aether Mailer. Values are encrypted at rest
 * (AES-256-GCM) and resolve like any other vault reference, so a provider can
 * hold both externally-managed and Aether Mailer-managed secrets.
 */
export declare const vaultSecret: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "vault_secret";
    schema: undefined;
    columns: {
        vaultSecretId: import("drizzle-orm/pg-core").PgColumn<{
            name: "vaultSecretId";
            tableName: "vault_secret";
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
        vaultProviderId: import("drizzle-orm/pg-core").PgColumn<{
            name: "vaultProviderId";
            tableName: "vault_secret";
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
            tableName: "vault_secret";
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
        value: import("drizzle-orm/pg-core").PgColumn<{
            name: "value";
            tableName: "vault_secret";
            dataType: "custom";
            columnType: "PgCustomColumn";
            data: string;
            driverParam: string;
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
            pgColumnBuilderBrand: 'PgCustomColumnBuilderBrand';
        }>;
        description: import("drizzle-orm/pg-core").PgColumn<{
            name: "description";
            tableName: "vault_secret";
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
            tableName: "vault_secret";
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
        updatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "updatedAt";
            tableName: "vault_secret";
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
export declare const apiCreateVaultSecret: z.ZodObject<{
    vaultProviderId: z.ZodString;
    name: z.ZodString;
    value: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiUpdateVaultSecret: z.ZodObject<{
    vaultSecretId: z.ZodString;
    name: z.ZodString;
    value: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiRemoveVaultSecret: z.ZodObject<{
    vaultSecretId: z.ZodString;
}, z.core.$strip>;
export declare const apiRemoveVaultProvider: z.ZodObject<{
    vaultProviderId: z.ZodString;
}, z.core.$strip>;
export declare const apiTestVaultProvider: z.ZodObject<{
    vaultProviderId: z.ZodOptional<z.ZodString>;
    config: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        providerType: z.ZodLiteral<"hashicorp">;
        url: z.ZodString;
        token: z.ZodString;
        namespace: z.ZodOptional<z.ZodString>;
        mount: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"infisical">;
        siteUrl: z.ZodDefault<z.ZodString>;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
        projectId: z.ZodString;
        environmentSlug: z.ZodString;
        secretPath: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aws">;
        region: z.ZodString;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
        endpoint: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"aws-parameter-store">;
        region: z.ZodString;
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
        endpoint: z.ZodOptional<z.ZodString>;
        parameterPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"doppler">;
        serviceToken: z.ZodString;
        project: z.ZodOptional<z.ZodString>;
        config: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"azure">;
        vaultUri: z.ZodString;
        tenantId: z.ZodString;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"scaleway">;
        region: z.ZodDefault<z.ZodString>;
        projectId: z.ZodString;
        secretKey: z.ZodString;
        apiUrl: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"phase">;
        token: z.ZodString;
        appId: z.ZodString;
        env: z.ZodString;
        path: z.ZodDefault<z.ZodString>;
        apiUrl: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"gcp">;
        projectId: z.ZodString;
        clientEmail: z.ZodString;
        privateKey: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"oci">;
        region: z.ZodString;
        tenancyId: z.ZodString;
        userId: z.ZodString;
        fingerprint: z.ZodString;
        privateKey: z.ZodString;
        compartmentId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"onepassword">;
        connectUrl: z.ZodString;
        token: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"vaultwarden">;
        identityUrl: z.ZodDefault<z.ZodString>;
        apiUrl: z.ZodDefault<z.ZodString>;
        clientId: z.ZodString;
        clientSecret: z.ZodString;
        organizationId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"kubernetes">;
        apiUrl: z.ZodString;
        token: z.ZodString;
        namespace: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"docker">;
        mountPath: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        providerType: z.ZodLiteral<"generic">;
        baseUrl: z.ZodString;
        token: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>], "providerType">>;
}, z.core.$strip>;
export declare const apiListVaultSecretNames: z.ZodObject<{
    vaultProviderId: z.ZodString;
    projectId: z.ZodString;
    environmentId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
