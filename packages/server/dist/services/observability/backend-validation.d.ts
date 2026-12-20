/**
 * Configuration-time validation for external Prometheus/Grafana URLs.
 *
 * Modeled on the AI endpoint guard (`utils/ai/runtime.ts`) so reviewers see
 * one familiar policy: http/https only, no embedded credentials, cloud
 * metadata/link-local always blocked, private networks allowed by default on
 * Self (`allowPrivateNetworks: true`) and denied on Cloud.
 *
 * This does not resolve DNS: proxies and network policies remain the
 * enforcement point against DNS rebinding. Callers must apply request
 * timeouts, redirect limits, and minimal credential scopes separately.
 */
export type ObservabilityBackendKind = "prometheus" | "grafana";
export declare class ObservabilityBackendError extends Error {
    readonly kind: ObservabilityBackendKind;
    readonly retryable = false;
    constructor(kind: ObservabilityBackendKind, message: string);
}
/**
 * Validate and normalize an external backend URL before it is stored or used.
 * Returns the canonical URL without credentials, query, or fragment.
 */
export declare const validateObservabilityBackendUrl: (rawUrl: string, kind: ObservabilityBackendKind, { allowPrivateNetworks }?: {
    allowPrivateNetworks?: boolean;
}) => string;
