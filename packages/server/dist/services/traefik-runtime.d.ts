import { type TlsProbeResult } from "../utils/tls/runtime-probe.js";
import type { MainTraefikConfig } from "../utils/traefik/types.js";
export type { CertificateTrustResult, TlsNetworkContext, TlsOperationalState, TlsProbeOptions, TlsProbeResult, TlsTrustPolicy, TlsVerificationContext, } from "../utils/tls/runtime-probe.js";
export { probeTlsEndpoint } from "../utils/tls/runtime-probe.js";
/** Active acceptance check used after a certificate is deployed. */
export declare function verifyTraefikTls(params: {
    hostname: string;
    serverId?: string | null;
    certificatePem?: string;
    allowUntrustedChain?: boolean;
    verificationContext?: import("../utils/tls/runtime-probe.js").TlsVerificationContext;
    expectedFingerprint?: string;
}): Promise<TlsProbeResult>;
export type TraefikRuntimeState = "running" | "stopped" | "unavailable";
export type TraefikIssueSeverity = "error" | "warning" | "info";
export interface TraefikIssue {
    severity: TraefikIssueSeverity;
    message: string;
    source?: string;
}
export interface TraefikRouterRuntime {
    name: string;
    provider: string;
    rule: string | null;
    entryPoints: string[];
    service: string | null;
    middlewares: string[];
    tls: boolean;
    certResolver?: string | null;
    status: "enabled" | "disabled" | "unknown";
    using: string[];
    error?: string | null;
}
export interface TraefikServiceRuntime {
    name: string;
    provider: string;
    type: string;
    status: "enabled" | "disabled" | "unknown";
    serverCount: number | null;
    serverStatus?: Record<string, string>;
    usedBy?: string[];
}
export interface TraefikCertificateInventoryItem {
    id: string;
    source: "acme" | "file" | "managed";
    resolver?: string | null;
    storePath?: string | null;
    subject?: string | null;
    issuer?: string | null;
    commonName?: string | null;
    sans: string[];
    notBefore?: string | null;
    notAfter?: string | null;
    fingerprint?: string | null;
    domains: string[];
    usedByRouters: string[];
    status: "valid" | "expiring" | "expired" | "pending" | "unknown";
    daysUntilExpiration: number | null;
    managedCertificateId?: string | null;
}
export interface TraefikRuntimeOverview {
    status: TraefikRuntimeState;
    version: string | null;
    message?: string | null;
    entryPoints: Array<{
        name: string;
        address: string | null;
    }>;
    routers: TraefikRouterRuntime[];
    services: TraefikServiceRuntime[];
    middlewares: Array<{
        name: string;
        type: string;
        provider?: string;
        status?: string;
    }>;
    issues: TraefikIssue[];
    acmeResolvers: Array<{
        name: string;
        storage: string | null;
        caServer: string | null;
        emailConfigured: boolean;
        challenge: "http" | "tls" | "dns" | "unknown";
    }>;
    certificates: TraefikCertificateInventoryItem[];
    certificateErrors: TraefikIssue[];
    configFileCount: number;
    configFileLimitReached: boolean;
    configParseErrors: number;
    runtimeAvailable: boolean;
    checkedAt: string;
}
export declare function httpAuthorizationFailure(logs: string, host: string): boolean;
export declare function failedHttpAuthorization(host: string, serverId: string | null): Promise<boolean>;
export declare const getStaticConfig: (serverId: string | null | undefined) => Promise<{
    config: MainTraefikConfig | null;
    raw: string | null;
    parseError: boolean;
}>;
export declare const getTraefikAcmeResolvers: (config: MainTraefikConfig | null) => {
    name: string;
    storage: string | null;
    caServer: string | null;
    emailConfigured: boolean;
    challenge: "dns" | "http" | "tls" | "unknown";
}[];
export declare const readAcmeCertificates: (serverId: string | null | undefined, resolvers: Array<{
    name: string;
    storage: string | null;
}>) => Promise<{
    certificates: TraefikCertificateInventoryItem[];
    errors: TraefikIssue[];
}>;
export declare const getTraefikRuntimeOverview: (serverId?: string | null, runtimeOnly?: boolean) => Promise<TraefikRuntimeOverview>;
export declare const findTraefikRuntimeRouterForHost: (serverId: string | null | undefined, host: string, pathPrefix?: string) => Promise<{
    overview: TraefikRuntimeOverview;
    matches: TraefikRouterRuntime[];
}>;
export declare const validateTraefikRoutingConfig: (params: {
    serverId?: string | null;
    entrypoint?: string | null;
    certResolver?: string | null;
    certificateType?: string | null;
    letsEncryptEmail?: string | null;
    https?: boolean;
    fileCertificate?: boolean;
}) => Promise<{
    ok: boolean;
    issues: string[];
    entrypoints: string[];
    resolvers: string[];
    configPresent: boolean;
}>;
export declare const isSensitiveTraefikPath: (filePath: string) => boolean;
export declare const redactTraefikConfigContent: (filePath: string, content: string) => string;
