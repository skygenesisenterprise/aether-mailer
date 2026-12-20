import { classifyIdentityProviderFailure, type IdentityCapabilityMatrix, type IdentityProviderCategory, type IdentityProviderHealth, type IdentityProviderType } from "../utils/identity/index.js";
/**
 * Provider row shape the health probe needs. Kept structural so the tRPC layer
 * can hand over a database row without the service depending on the schema.
 */
export interface IdentityProviderRecord {
    providerId: string;
    issuer: string;
    domain: string;
    oidcConfig: string | null;
    samlConfig: string | null;
    ldapConfig?: string | null;
    oauthConfig?: string | null;
}
export interface IdentityProviderDescriptor {
    providerType: IdentityProviderType;
    category: IdentityProviderCategory;
    capabilities: IdentityCapabilityMatrix;
}
/**
 * Capabilities each protocol exposes.
 *
 * OIDC and SAML are the protocols implemented today; LDAP / Active Directory
 * declare the directory-side capabilities they will provide so the UI can
 * render the same catalog ahead of the adapter shipping.
 */
export declare const getIdentityCapabilities: (protocol: IdentityProviderType) => IdentityCapabilityMatrix;
/**
 * Capability matrix for every provider type, so the Console can show what a
 * provider supports before one is connected.
 */
export declare const listIdentityProviderDescriptors: () => IdentityProviderDescriptor[];
export declare const resolveIdentityProviderProtocol: (provider: Pick<IdentityProviderRecord, "oidcConfig" | "samlConfig" | "ldapConfig" | "oauthConfig">) => IdentityProviderType;
/**
 * Probes an identity provider and reports structured diagnostics.
 *
 * OIDC performs a real discovery request so a `connected` status means the
 * provider metadata was fetched and validated; SAML is validated structurally
 * because there is no universal network endpoint to probe. No secret (client
 * secret, certificate material, bind password) is ever returned.
 */
export declare const getIdentityProviderHealth: (provider: IdentityProviderRecord) => Promise<IdentityProviderHealth>;
/**
 * Exposed for tests: classifies a raw provider error message.
 * @internal
 */
export declare const classifyIdentityProviderError: typeof classifyIdentityProviderFailure;
