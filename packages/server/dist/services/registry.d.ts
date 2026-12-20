import { type apiCreateRegistry, registry } from "../db/schema/index.js";
import { createOciRegistryAdapter, type RegistryCredentials } from "../utils/registry/index.js";
import type { z } from "zod";
export type Registry = typeof registry.$inferSelect;
export declare function safeDockerLoginCommand(registry: string | null | undefined, user: string | null | undefined, pass: string | null | undefined): string;
/**
 * Creates a registry record.
 *
 * Nothing is executed against the endpoint here: a connection is verified with
 * `testConnection` through the OCI adapter, and credentials are resolved when a
 * deployment actually pulls or pushes. Saving a registry therefore never
 * depends on a host being reachable, or on credentials being copied onto one.
 */
export declare const createRegistry: (input: z.infer<typeof apiCreateRegistry>, organizationId: string) => Promise<{
    allowAnonymous: boolean;
    authMethod: "basic" | "none" | "token";
    createdAt: string;
    credentialSource: "inline" | "secret";
    imagePrefix: string | null;
    namespace: string | null;
    organizationId: string;
    password: string | null;
    providerType: "acr" | "artifactory" | "distribution" | "docker-hub" | "ecr" | "gar" | "generic-oci" | "ghcr" | "gitlab" | "harbor" | "nexus" | "quay" | "zot";
    registryId: string;
    registryName: string;
    registryType: "cloud" | "selfHosted";
    registryUrl: string;
    username: string | null;
    vaultSecretId: string | null;
}>;
export declare const removeRegistry: (registryId: string) => Promise<{
    allowAnonymous: boolean;
    authMethod: "basic" | "none" | "token";
    createdAt: string;
    credentialSource: "inline" | "secret";
    imagePrefix: string | null;
    namespace: string | null;
    organizationId: string;
    password: string | null;
    providerType: "acr" | "artifactory" | "distribution" | "docker-hub" | "ecr" | "gar" | "generic-oci" | "ghcr" | "gitlab" | "harbor" | "nexus" | "quay" | "zot";
    registryId: string;
    registryName: string;
    registryType: "cloud" | "selfHosted";
    registryUrl: string;
    username: string | null;
    vaultSecretId: string | null;
}>;
/**
 * Updates a registry record.
 *
 * An empty password keeps the stored one, so a form that never received the
 * secret can still submit. Moving to a secret reference drops the inline
 * fallback; moving back to inline drops the reference, so a record never keeps
 * two sources of truth.
 */
export declare const updateRegistry: (registryId: string, registryData: Partial<Registry> & {
    serverId?: string | null;
}) => Promise<{
    registryId: string;
    registryName: string;
    providerType: "acr" | "artifactory" | "distribution" | "docker-hub" | "ecr" | "gar" | "generic-oci" | "ghcr" | "gitlab" | "harbor" | "nexus" | "quay" | "zot";
    registryUrl: string;
    namespace: string | null;
    imagePrefix: string | null;
    authMethod: "basic" | "none" | "token";
    credentialSource: "inline" | "secret";
    vaultSecretId: string | null;
    username: string | null;
    password: string | null;
    allowAnonymous: boolean;
    createdAt: string;
    registryType: "cloud" | "selfHosted";
    organizationId: string;
}>;
export declare const findRegistryById: (registryId: string) => Promise<{
    allowAnonymous: boolean;
    authMethod: "basic" | "none" | "token";
    createdAt: string;
    credentialSource: "inline" | "secret";
    imagePrefix: string | null;
    namespace: string | null;
    organizationId: string;
    providerType: "acr" | "artifactory" | "distribution" | "docker-hub" | "ecr" | "gar" | "generic-oci" | "ghcr" | "gitlab" | "harbor" | "nexus" | "quay" | "zot";
    registryId: string;
    registryName: string;
    registryType: "cloud" | "selfHosted";
    registryUrl: string;
    username: string | null;
    vaultSecretId: string | null;
}>;
export declare const findRegistryByIdWithCredentials: (registryId: string) => Promise<{
    allowAnonymous: boolean;
    authMethod: "basic" | "none" | "token";
    createdAt: string;
    credentialSource: "inline" | "secret";
    imagePrefix: string | null;
    namespace: string | null;
    organizationId: string;
    password: string | null;
    providerType: "acr" | "artifactory" | "distribution" | "docker-hub" | "ecr" | "gar" | "generic-oci" | "ghcr" | "gitlab" | "harbor" | "nexus" | "quay" | "zot";
    registryId: string;
    registryName: string;
    registryType: "cloud" | "selfHosted";
    registryUrl: string;
    username: string | null;
    vaultSecretId: string | null;
}>;
export declare const findAllRegistryByOrganizationId: (organizationId: string) => Promise<{
    allowAnonymous: boolean;
    authMethod: "basic" | "none" | "token";
    createdAt: string;
    credentialSource: "inline" | "secret";
    imagePrefix: string | null;
    namespace: string | null;
    organizationId: string;
    password: string | null;
    providerType: "acr" | "artifactory" | "distribution" | "docker-hub" | "ecr" | "gar" | "generic-oci" | "ghcr" | "gitlab" | "harbor" | "nexus" | "quay" | "zot";
    registryId: string;
    registryName: string;
    registryType: "cloud" | "selfHosted";
    registryUrl: string;
    username: string | null;
    vaultSecretId: string | null;
}[]>;
/**
 * Reads the credentials a registry authenticates with.
 *
 * With `credentialSource = "secret"` the value comes from the Secrets Manager
 * through `vaultSecretId`; otherwise the inline columns are used. Credentials
 * are returned to the caller only — never persisted, echoed or logged.
 */
export declare const resolveRegistryCredentials: (registry: Pick<Registry, "authMethod" | "allowAnonymous" | "credentialSource" | "vaultSecretId" | "username" | "password">) => Promise<RegistryCredentials | null>;
/**
 * A referenced secret either carries both fields as JSON (`{"username":…,
 * "password":…}`, or `token`) or holds the password alone — in which case the
 * username comes from the registry record, or from the provider when it is
 * fixed (e.g. `AWS` for ECR).
 */
export declare const parseRegistrySecretValue: (value: string | null | undefined, fallbackUsername?: string | null) => RegistryCredentials;
/**
 * Builds the adapter for a stored registry, resolving its credentials so the
 * caller never handles them. Provider-specific details stay in the descriptor.
 */
export declare const createAdapterForRegistry: (registry: Registry) => Promise<ReturnType<typeof createOciRegistryAdapter>>;
/**
 * Loads a registry and enforces that it belongs to the organization asking for
 * it, so every operation is scoped the same way.
 */
export declare const findRegistryInOrganization: (registryId: string, organizationId: string) => Promise<Registry>;
/**
 * Merges the connection fields a form is holding with the stored record, so an
 * edit can be tested without re-typing credentials the Console never received.
 */
export declare const mergeRegistryConnection: (stored: Registry, override: Partial<Pick<Registry, "providerType" | "registryUrl" | "authMethod" | "credentialSource" | "allowAnonymous" | "username" | "password" | "vaultSecretId">>) => Promise<import("../utils/registry/index.js").ContainerRegistryAdapter>;
/**
 * Adapter for a connection that has not been saved yet, used when the Console
 * tests a registry before creating it.
 */
export declare const createAdapterForConnection: (input: {
    providerType: Registry["providerType"];
    registryUrl: string;
    authMethod?: Registry["authMethod"] | null;
    credentialSource?: Registry["credentialSource"] | null;
    allowAnonymous?: boolean | null;
    username?: string | null;
    password?: string | null;
    vaultSecretId?: string | null;
}) => Promise<ReturnType<typeof createOciRegistryAdapter>>;
