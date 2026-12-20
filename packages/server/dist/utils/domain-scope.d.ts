export declare function analyzeHostname(input: string): {
    hostname: string;
    valid: boolean;
    registrableDomain: string | null;
    publicCertificateEligible: boolean;
};
export type DomainScope = "public" | "localhost" | "lan" | "local" | "custom";
export interface DomainRequirements {
    scope: DomainScope;
    requiresPublicDns: boolean;
    allowsPublicAcme: boolean;
}
export declare const deriveInternalDnsZone: (host: string) => string;
export declare const getDomainRequirements: (host: string) => DomainRequirements;
/**
 * Whether the hostname can only be reached inside the private network. Used by
 * the UI to hide public-DNS helpers and to warn before a public certificate
 * resolver is selected.
 */
export declare const isInternalDomainScope: (scope: DomainScope) => scope is "custom" | "lan" | "local" | "localhost";
