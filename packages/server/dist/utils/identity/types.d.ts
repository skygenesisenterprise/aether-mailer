/**
 * Identity & Access provider model.
 *
 * Aether Mailer integrates with the identity infrastructure the user already runs
 * instead of forcing a specific vendor. Providers are addressed by protocol
 * (OIDC, SAML 2.0, LDAP, Active Directory) rather than by product, so a new
 * OIDC-compatible vendor needs no dedicated implementation.
 *
 * These types are shared by the server adapters and the Console so the
 * capability/health contract stays identical on both sides.
 */
/**
 * Provider types Aether Mailer can describe.
 *
 * `ldap`, `active-directory`, `oauth2` and `custom` are part of the target
 * architecture (issue #46) and are already surfaced in the capability catalog;
 * incremental implementations plug into the same contract without a redesign.
 */
export declare const identityProviderTypes: readonly ["oidc", "saml", "ldap", "active-directory", "oauth2", "custom"];
export type IdentityProviderType = (typeof identityProviderTypes)[number];
export declare const identityProviderLabels: Record<IdentityProviderType, string>;
export declare const identityProviderDescriptions: Record<IdentityProviderType, string>;
export declare const identityProviderCategoryOrder: readonly ["federated", "directory", "social", "custom"];
export type IdentityProviderCategory = (typeof identityProviderCategoryOrder)[number];
export declare const identityProviderCategory: Record<IdentityProviderType, IdentityProviderCategory>;
export declare const identityProviderCategoryLabels: Record<IdentityProviderCategory, string>;
export declare const identityProviderCategoryDescriptions: Record<IdentityProviderCategory, string>;
/** Capabilities a provider may expose. Mirrors the adapter responsibilities. */
export declare const identityCapabilities: readonly ["singleSignOn", "singleLogout", "refreshTokens", "pkce", "userProvisioning", "groupSync", "roleMapping", "directorySearch", "jitProvisioning", "certificateRotation", "connectionDiagnostics"];
export type IdentityCapability = (typeof identityCapabilities)[number];
export type IdentityCapabilityMatrix = Record<IdentityCapability, boolean>;
export declare const identityCapabilityLabels: Record<IdentityCapability, string>;
/** Every capability disabled — the safe default for adapters not implemented yet. */
export declare const noIdentityCapabilities: IdentityCapabilityMatrix;
/** Every capability enabled. */
export declare const fullIdentityCapabilities: IdentityCapabilityMatrix;
/**
 * Whether a provider may still authenticate users when the identity provider is
 * temporarily unavailable. Self-hosted installs must not depend on a SaaS IdP.
 */
export declare const identityProviderFallbackAvailable = true;
export type IdentityProviderHealthStatus = "connected" | "degraded" | "unreachable" | "misconfigured" | "authenticationExpired";
/** Identity information resolved from the provider, never including secrets. */
export interface IdentityProviderIdentity {
    /** Issuer / entity id reported by the provider. */
    issuer: string | null;
    /** OIDC endpoints discovered from the provider's metadata. */
    authorizationEndpoint?: string | null;
    tokenEndpoint?: string | null;
    userInfoEndpoint?: string | null;
    jwksUri?: string | null;
    /** SAML endpoint / entity id. */
    ssoUrl?: string | null;
    /** Scopes advertised as supported, when the provider reports them. */
    scopesSupported?: string[];
}
export interface IdentityProviderHealth {
    status: IdentityProviderHealthStatus;
    checkedAt: string;
    /** Round-trip time of the probe, when one could be measured. */
    latencyMs: number | null;
    /** Actionable explanation, safe to show to the user. */
    message: string | null;
    /** What the user has to do, when the status is not `connected`. */
    remediation: string | null;
    protocol: IdentityProviderType;
    capabilities: IdentityCapabilityMatrix;
    identity?: IdentityProviderIdentity | null;
}
/**
 * Classifies a failed health probe.
 *
 * Kept pure (and exported) so the mapping is unit-testable: providers fail with
 * wildly different messages, and the user-facing status has to stay stable.
 */
export declare const classifyIdentityProviderFailure: (message: string) => IdentityProviderHealthStatus;
export declare const IDENTITY_REQUEST_TIMEOUT_MS = 10000;
/** `fetch` with a bounded timeout so a slow IdP cannot hang the health probe. */
export declare const identityFetch: (url: string, init?: RequestInit) => Promise<Response>;
