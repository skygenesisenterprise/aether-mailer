import type { TlsTrustPolicy, TlsVerificationContext } from "../utils/tls/runtime-probe.js";
/**
 * Authorized ingress addresses are derived from Aether Mailer's own managed server
 * configuration and administrator-provided bindings. Never from a DNS result
 * alone: a private DNS answer is not an access authorization.
 */
export declare const authorizedIngressAddresses: (params: {
    organizationId: string;
    serverId?: string | null;
}) => Promise<string[]>;
export declare const trustPolicyForTarget: (customCaPem?: string) => TlsTrustPolicy;
export declare function buildTlsVerificationContext(params: {
    hostname: string;
    organizationId: string;
    serverId?: string | null;
    trustPolicy?: TlsTrustPolicy;
    customCaPem?: string;
}): Promise<TlsVerificationContext>;
