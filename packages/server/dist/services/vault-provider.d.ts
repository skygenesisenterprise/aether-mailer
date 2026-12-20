import { type apiCreateVaultProvider, type apiCreateVaultSecret, type apiUpdateVaultSecret, type VaultProviderAssignment, type VaultProviderConfig, vaultProvider } from "../db/schema/index.js";
import { type VaultCapabilityMatrix, type VaultProviderCategory, type VaultProviderType, type VaultSecretRecord } from "../utils/vault/index.js";
import type { z } from "zod";
export type VaultProvider = typeof vaultProvider.$inferSelect;
export declare const VAULT_SECRET_MASK = "********";
export declare const maskVaultProviderConfig: (config: VaultProviderConfig) => VaultProviderConfig;
export declare const mergeVaultProviderConfig: (incoming: VaultProviderConfig, existing: VaultProviderConfig) => VaultProviderConfig;
export declare const createVaultProvider: (input: z.infer<typeof apiCreateVaultProvider>, organizationId: string) => Promise<{
    assignments: {
        projectId: string;
        environmentIds: string[];
    }[];
    config: {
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
    createdAt: string;
    name: string;
    organizationId: string;
    providerType: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
    vaultProviderId: string;
}>;
export declare const findVaultProviderById: (vaultProviderId: string) => Promise<{
    assignments: {
        projectId: string;
        environmentIds: string[];
    }[];
    config: {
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
    createdAt: string;
    name: string;
    organizationId: string;
    providerType: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
    vaultProviderId: string;
}>;
export declare const findVaultProviderInOrganization: (vaultProviderId: string, organizationId: string) => Promise<{
    assignments: {
        projectId: string;
        environmentIds: string[];
    }[];
    config: {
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
    createdAt: string;
    name: string;
    organizationId: string;
    providerType: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
    vaultProviderId: string;
}>;
export declare const findVaultProvidersByOrganizationId: (organizationId: string) => Promise<{
    assignments: {
        projectId: string;
        environmentIds: string[];
    }[];
    config: {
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
    createdAt: string;
    name: string;
    organizationId: string;
    providerType: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
    vaultProviderId: string;
}[]>;
export declare const updateVaultProvider: (vaultProviderId: string, name: string, config: VaultProviderConfig, assignments: VaultProviderAssignment[]) => Promise<{
    vaultProviderId: string;
    name: string;
    providerType: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
    config: {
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
    assignments: {
        projectId: string;
        environmentIds: string[];
    }[];
    organizationId: string;
    createdAt: string;
}>;
export declare const removeVaultProvider: (vaultProviderId: string) => Promise<{
    assignments: {
        projectId: string;
        environmentIds: string[];
    }[];
    config: {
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
    createdAt: string;
    name: string;
    organizationId: string;
    providerType: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
    vaultProviderId: string;
}>;
export declare const testVaultProviderConnection: (config: VaultProviderConfig) => Promise<void>;
export declare const listVaultProviderSecretNames: (config: VaultProviderConfig) => Promise<string[]>;
export interface VaultProviderDescriptor {
    providerType: VaultProviderType;
    category: VaultProviderCategory;
    capabilities: VaultCapabilityMatrix;
}
/**
 * Capability matrix for every provider type, so the Console can show what a
 * provider supports before it is connected.
 */
export declare const listVaultProviderDescriptors: () => VaultProviderDescriptor[];
export interface VaultProviderHealth {
    status: "connected" | "degraded" | "unreachable" | "misconfigured";
    checkedAt: string;
    latencyMs: number | null;
    message?: string;
    secretCount?: number;
}
/**
 * Probes a provider and reports its health. The probe reuses the adapter's
 * `testConnection`, so a provider reporting `connected` is also reachable for
 * the routine deploy-time resolution, and a follow-up listing tells the Console
 * how many secrets it can browse. No secret value ever leaves the adapter.
 */
export declare const getVaultProviderHealth: (config: VaultProviderConfig) => Promise<VaultProviderHealth>;
/**
 * Lists the secret *names* a provider exposes so the Console can browse them.
 * Values are never returned: the adapter only reports metadata.
 */
export declare const listVaultProviderSecrets: (config: VaultProviderConfig) => Promise<string[]>;
export declare const findVaultSecretById: (vaultSecretId: string) => Promise<{
    vaultSecretId: string;
    vaultProviderId: string;
    name: string;
    value: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
}>;
/**
 * Secrets Aether Mailer manages itself, encrypted at rest. They resolve through the
 * same `${{vault.<provider>.<name>}}` syntax as the provider's own secrets.
 */
export declare const listVaultSecretsForProvider: (vaultProviderId: string) => Promise<{
    vaultSecretId: string;
    vaultProviderId: string;
    name: string;
    value: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
}[]>;
/**
 * Every managed secret of an organization, with the provider it belongs to.
 *
 * Values are never selected: consumers that only need to *reference* a secret —
 * a container registry, for instance — get its identity and nothing else.
 */
export declare const listOrganizationVaultSecrets: (organizationId: string) => Promise<{
    vaultSecretId: string;
    name: string;
    description: string | null;
    vaultProviderId: string;
    providerName: string;
    providerType: "aws" | "aws-parameter-store" | "azure" | "docker" | "doppler" | "gcp" | "generic" | "hashicorp" | "infisical" | "kubernetes" | "oci" | "onepassword" | "phase" | "scaleway" | "vaultwarden";
}[]>;
export declare const createVaultSecret: (input: z.infer<typeof apiCreateVaultSecret>, organizationId: string) => Promise<{
    createdAt: string;
    description: string | null;
    name: string;
    updatedAt: string;
    value: string;
    vaultProviderId: string;
    vaultSecretId: string;
}>;
export declare const updateVaultSecret: (input: z.infer<typeof apiUpdateVaultSecret>, organizationId: string) => Promise<{
    vaultSecretId: string;
    vaultProviderId: string;
    name: string;
    value: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
}>;
export declare const removeVaultSecret: (vaultSecretId: string, organizationId: string) => Promise<boolean>;
/**
 * Richer sibling of `listVaultProviderSecrets`: the same secret names plus the
 * source and whether each value can be resolved. Providers that only implement
 * `listSecretNames` fall back to names marked as resolvable.
 */
export declare const listVaultProviderSecretRecords: (config: VaultProviderConfig) => Promise<VaultSecretRecord[]>;
