export type TlsOperationalState = "PENDING" | "ISSUING" | "ISSUED" | "DEPLOYING" | "DEPLOYED" | "VERIFYING" | "OPERATIONAL" | "DEGRADED" | "FAILED" | "STAGING_VALIDATED";
export type TlsNetworkContext = "public" | "private" | "hybrid";
export type TlsTrustPolicy = "public-ca" | "custom-ca" | "acme-staging";
export interface TlsVerificationContext {
    hostname: string;
    organizationId: string;
    serverId: string | null;
    networkContext: TlsNetworkContext;
    trustPolicy: TlsTrustPolicy;
    authorizedIngressAddresses: string[];
    /** Optional administrator-managed CA bundle for the `custom-ca` policy. */
    customCaPem?: string;
}
export interface CertificateTrustResult {
    trusted: boolean;
    hostnameValid: boolean;
    chainValid: boolean;
    stagingAccepted: boolean;
    fingerprintMatched: boolean | null;
    validityValid: boolean;
    negotiatedTrustValid: boolean;
}
export interface TlsProbeCertificate {
    subject: string;
    issuer: string;
    commonName: string | null;
    notBefore: string;
    notAfter: string;
    fingerprint: string;
    serialNumber: string;
    sans: string[];
    trusted: boolean;
    hostnameValid: boolean;
    defaultCertificate: boolean;
    chainValid?: boolean;
    stagingAccepted?: boolean;
}
export interface TlsProbeResult {
    hostname: string;
    port: number;
    state: TlsOperationalState;
    ok: boolean;
    checkedAt: string;
    address: string | null;
    networkContext?: TlsNetworkContext;
    trustPolicy?: TlsTrustPolicy;
    protocol: string | null;
    cipher: string | null;
    certificate: TlsProbeCertificate | null;
    trust: CertificateTrustResult;
    /** True when a fingerprint was supplied and the served certificate matched. */
    fingerprintMatched: boolean | null;
    issues: string[];
    latencyMs: number;
}
export interface TlsProbeOptions {
    hostname: string;
    port?: number;
    serverId?: string | null;
    /** PEM of the certificate we intended to deploy. */
    expectedCertificatePem?: string;
    /** SHA-256 DER fingerprint (hex or colon separated) to compare against. */
    expectedFingerprint?: string;
    /**
     * Backward-compatible name. It used to report an untrusted chain as trusted.
     * It now only selects staging acceptance and never sets `trusted` to true.
     */
    allowUntrustedChain?: boolean;
    /** Legacy private flag. Private targets also require an authorized address list. */
    allowPrivateAddress?: boolean;
    /** Typed verification context. Takes precedence over legacy flags. */
    verificationContext?: TlsVerificationContext;
    networkContext?: TlsNetworkContext;
    trustPolicy?: TlsTrustPolicy;
    authorizedIngressAddresses?: string[];
    customCaPem?: string;
    /** Inspect only; never report a diagnostic handshake as trusted. */
    diagnostic?: boolean;
    timeoutMs?: number;
}
export declare function normalizeFingerprint(value: string): string;
export declare function certificateFingerprint(pem: string): string;
/**
 * Evaluate trust from material inspected off the wire. OpenSSL is used where a
 * local trusted handshake is possible; manual chain verification is only a
 * supplementary signal, never a replacement for PKIX.
 */
export declare function evaluateCertificateTrust(params: {
    chainPem: string;
    hostname: string;
    notBefore: string;
    notAfter: string;
    trustPolicy: TlsTrustPolicy;
    expectedFingerprint?: string | null;
    servedFingerprint?: string | null;
    trustedByOpenSsl?: boolean | null;
    customCaPem?: string;
    now?: number;
}): CertificateTrustResult;
export declare function probeTlsEndpoint(options: TlsProbeOptions): Promise<TlsProbeResult>;
