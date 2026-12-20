import { type VaultProviderConfig } from "../../db/schema/index.js";
import type { VaultClient } from "./types.js";
export type { VaultClient, VaultSecretRecord } from "./types.js";
export declare const VAULT_REF_REGEX: RegExp;
export declare const getVaultClient: (providerType: VaultProviderConfig["providerType"]) => VaultClient<{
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
}>;
export type VaultProviderType = VaultProviderConfig["providerType"];
/**
 * Where a provider can be operated. `managed` means an external SaaS reached
 * through its own API, `self-hosted` an instance or endpoint you run yourself,
 * and `internal` secrets read from the deployment runtime itself.
 */
export type VaultProviderCategory = "managed" | "self-hosted" | "internal";
/**
 * Explicit capability matrix per provider, surfaced in the Console so a
 * connected provider always shows exactly what it supports. Keeping it next to
 * the adapters means the API and the UI cannot disagree.
 */
export type VaultCapabilityMatrix = {
    /** Resolve `${{vault.*}}` references at deploy time (runtime injection). */
    readSecrets: boolean;
    /** Browse secret names from the Console — never their values. */
    listSecrets: boolean;
    /** Probe the provider with `testConnection`. */
    healthChecks: boolean;
    /** Support the `${{vault.<name>.secret:FIELD}}` JSON field syntax. */
    jsonFields: boolean;
    /** Provider-native rotation (V2 of the Secrets Manager roadmap). */
    rotation: boolean;
};
export declare const vaultProviderTypes: VaultProviderType[];
/**
 * `listSecrets` is derived from the adapter itself, so a provider can never
 * advertise a capability the adapter does not implement.
 */
export declare const getVaultCapabilities: (providerType: VaultProviderType) => VaultCapabilityMatrix;
export declare const getVaultProviderCategory: (providerType: VaultProviderType) => VaultProviderCategory;
export type VaultResolutionScope = {
    organizationId: string;
    projectId: string;
    environmentId?: string;
};
export declare const isVaultProviderAssigned: (assignments: {
    projectId: string;
    environmentIds: string[];
}[], projectId: string, environmentId?: string) => boolean;
export declare const resolveVaultReferences: (rawEnv: string | null | undefined, scope?: VaultResolutionScope) => Promise<string | null>;
type EnvBearingEntity = {
    env: string | null;
    buildArgs?: string | null;
    buildSecrets?: string | null;
    environment: {
        environmentId: string;
        env: string | null;
        project: {
            projectId: string;
            env: string | null;
            organizationId: string;
        };
    };
};
export declare const withResolvedVaultRefs: <T extends EnvBearingEntity>(entity: T) => Promise<T>;
