import { type TlsProbeResult, type TlsVerificationContext } from "../utils/tls/runtime-probe.js";
export type IngressHealthCode = "DNS_RESOLUTION_FAILED" | "NO_AUTHORIZED_INGRESS_ENDPOINT" | "TCP_CONNECTION_FAILED" | "TLS_HANDSHAKE_FAILED" | "CERTIFICATE_NOT_TRUSTED" | "CERTIFICATE_HOSTNAME_MISMATCH" | "CERTIFICATE_FINGERPRINT_MISMATCH" | "TRAEFIK_DEFAULT_CERT" | "CERTIFICATE_NOT_SERVED" | "ROUTER_NOT_FOUND" | "ROUTER_DISABLED" | "SERVICE_NOT_FOUND" | "BACKEND_UNREACHABLE" | "BACKEND_PORT_MISMATCH" | "CONFIGURATION_NOT_APPLIED" | "RUNTIME_VERIFICATION_UNAVAILABLE";
export interface IngressHealthResult {
    hostname: string;
    authorizedEndpoint: string | null;
    networkContext: TlsVerificationContext["networkContext"] | null;
    tls: TlsProbeResult | null;
    routerStatus: "enabled" | "disabled" | "missing" | "unknown";
    serviceStatus: "available" | "degraded" | "missing" | "unreachable" | "unknown";
    backendReachable: boolean | null;
    codes: IngressHealthCode[];
    checkedAt: string;
}
/**
 * Bounded backend/ingress health verification. TLS availability is kept
 * separate from HTTP application health: a valid handshake does not prove the
 * backend is healthy and an HTTP error does not make the certificate invalid.
 */
export declare function diagnoseIngressHealth(params: {
    hostname: string;
    organizationId: string;
    serverId?: string | null;
    port?: number;
    expectedCertificatePem?: string;
    expectedFingerprint?: string;
    path?: string | null;
    verificationContext?: TlsVerificationContext;
}): Promise<IngressHealthResult>;
