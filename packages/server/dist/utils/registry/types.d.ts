/**
 * Container Registry domain model.
 *
 * Aether Mailer integrates with the registry infrastructure the user already runs
 * instead of forcing a specific vendor. A registry is any endpoint capable of
 * serving OCI artifacts — Docker Hub is just one provider — so providers are
 * described by a common contract and a provider that only speaks the OCI
 * Distribution API needs no dedicated adapter.
 *
 * These types are shared by the server adapters and the Console so the
 * capability/health contract stays identical on both sides.
 */
/**
 * Provider types Aether Mailer can describe.
 *
 * `generic-oci` is the universal fallback: any OCI-compatible endpoint is
 * reachable through it, so the catalogue never becomes a hardcoded vendor list.
 */
export declare const registryProviderTypes: readonly ["docker-hub", "ghcr", "gitlab", "ecr", "gar", "acr", "quay", "artifactory", "harbor", "zot", "distribution", "nexus", "generic-oci"];
export type RegistryProviderType = (typeof registryProviderTypes)[number];
export declare const registryProviderLabels: Record<RegistryProviderType, string>;
export declare const registryProviderDescriptions: Record<RegistryProviderType, string>;
export declare const registryProviderCategoryOrder: readonly ["managed", "selfHosted", "generic"];
export type RegistryProviderCategory = (typeof registryProviderCategoryOrder)[number];
export declare const registryProviderCategory: Record<RegistryProviderType, RegistryProviderCategory>;
export declare const registryProviderCategoryLabels: Record<RegistryProviderCategory, string>;
export declare const registryProviderCategoryDescriptions: Record<RegistryProviderCategory, string>;
/**
 * How a registry authenticates.
 *
 * `secret` resolves credentials from the Secrets Manager through a secret
 * reference; `inline` keeps them on the registry record as a fallback. Cloud
 * registries are addressed with a short-lived token placed in the password
 * field, so they use the same basic-auth transport.
 */
export declare const registryAuthMethods: readonly ["none", "basic", "token"];
export type RegistryAuthMethod = (typeof registryAuthMethods)[number];
export declare const registryAuthMethodLabels: Record<RegistryAuthMethod, string>;
export declare const registryCredentialSources: readonly ["secret", "inline"];
export type RegistryCredentialSource = (typeof registryCredentialSources)[number];
export declare const registryCredentialSourceLabels: Record<RegistryCredentialSource, string>;
/** Capabilities a registry may expose. Mirrors the adapter responsibilities. */
export declare const registryCapabilities: readonly ["repositoryListing", "repositoryCreation", "repositoryDeletion", "tagListing", "manifestInspection", "digestInspection", "imageDeletion", "artifactSupport", "vulnerabilityScanning", "signatures", "sbom", "provenance", "retentionPolicies", "replication", "registryMirroring"];
export type RegistryCapability = (typeof registryCapabilities)[number];
export type RegistryCapabilityMatrix = Record<RegistryCapability, boolean>;
export declare const registryCapabilityLabels: Record<RegistryCapability, string>;
/** Every capability disabled — the safe default for providers we cannot probe. */
export declare const noRegistryCapabilities: RegistryCapabilityMatrix;
/** The capabilities the OCI Distribution API guarantees. */
export declare const ociRegistryCapabilities: RegistryCapabilityMatrix;
/**
 * Credentials handed to an adapter. Resolved by the caller from the Secrets
 * Manager or from the registry record, and never persisted or logged here.
 */
export interface RegistryCredentials {
    username?: string | null;
    password?: string | null;
}
export type RegistryHealthStatus = "connected" | "degraded" | "unreachable" | "misconfigured";
/**
 * Registry information resolved from the endpoint itself, never including
 * credentials.
 */
export interface RegistryIdentity {
    endpoint: string;
    /** `Docker-Distribution-Api-Version` served by the endpoint, when present. */
    apiVersion: string | null;
    /** Realm of the `WWW-Authenticate` challenge: identifies the auth service. */
    authRealm: string | null;
    /** Service named by the challenge, e.g. the registry host. */
    authService: string | null;
    /** Whether the endpoint accepted the supplied credentials. */
    authenticated: boolean;
    anonymous: boolean;
}
export interface RegistryHealth {
    status: RegistryHealthStatus;
    checkedAt: string;
    /** Round-trip time of the probe, when one could be measured. */
    latencyMs: number | null;
    /** Actionable explanation, safe to show to the user. */
    message: string | null;
    /** What the user has to do, when the status is not `connected`. */
    remediation: string | null;
    providerType: RegistryProviderType;
    capabilities: RegistryCapabilityMatrix;
    /** Number of repositories reported by the catalogue, when it can be read. */
    repositoryCount: number | null;
    /** Last error observed while talking to the registry, when any. */
    lastError: string | null;
    identity: RegistryIdentity | null;
}
/** A repository as listed by the registry. */
export interface RegistryRepository {
    name: string;
    /** Number of tags reported by the registry, when available. */
    tagCount: number | null;
}
export interface RegistryTag {
    tag: string;
    /** Digest the tag currently resolves to, when the registry reports it. */
    digest: string | null;
}
export interface RegistryManifest {
    repository: string;
    reference: string;
    /** Digest the reference resolves to, the immutable identity of the image. */
    digest: string;
    mediaType: string | null;
    sizeBytes: number | null;
    /** Raw manifest document, parsed when it is JSON. */
    raw: unknown;
}
/**
 * Classifies a failed registry probe.
 *
 * Kept pure (and exported) so the mapping is unit-testable: registries fail with
 * wildly different messages, and the user-facing status has to stay stable.
 */
export declare const classifyRegistryFailure: (message: string) => RegistryHealthStatus;
export declare const REGISTRY_REQUEST_TIMEOUT_MS = 10000;
/**
 * Turns a low-level `fetch` failure into something a user can act on.
 *
 * A registry probe can fail before any HTTP exchange happens — DNS, TCP, TLS —
 * and the runtime reports all of those as an opaque `fetch failed`. The status,
 * the message and the remediation the Console shows all depend on knowing which
 * one it was, so the cause is classified here and the endpoint is always named.
 */
export declare const describeRegistryNetworkError: (url: string, error: unknown) => string;
/** `fetch` with a bounded timeout so a slow registry cannot hang the probe. */
export declare const registryFetch: (url: string, init?: RequestInit) => Promise<Response>;
