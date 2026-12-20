import type { NormalizedMetricResult, ObservabilityProviderCapabilities, ObservabilityTargetView, TypedMetricQuery } from "./types.js";
export declare const PROMETHEUS_TIMEOUT_MS = 15000;
export declare const PROMETHEUS_STALE_THRESHOLD_SECONDS = 120;
export type PrometheusAuth = {
    kind: "none";
} | {
    kind: "bearer";
    token: string;
} | {
    kind: "basic";
    username: string;
    password: string;
};
export interface PrometheusClientOptions {
    baseUrl: string;
    auth?: PrometheusAuth;
    timeoutMs?: number;
    /** Self-hosted defaults to true (internal scrapes); Cloud passes false. */
    allowPrivateNetworks?: boolean;
}
/**
 * Minimal Prometheus HTTP adapter (reads only, no Grafana dependency).
 *
 * - Base URL is validated configuration-time (SSRF guard).
 * - Every request carries an explicit timeout; no unbounded waits.
 * - Errors are typed and redacted — tokens never leak into messages.
 */
export declare const createPrometheusClient: (options: PrometheusClientOptions) => {
    baseUrl: string;
    /** Liveness probe (`/-/healthy` returns 200 with an empty body). */
    health: () => Promise<boolean>;
    queryInstant: (query: TypedMetricQuery, expr: string) => Promise<NormalizedMetricResult>;
    queryRange: (query: TypedMetricQuery, expr: string) => Promise<NormalizedMetricResult>;
    targets: () => Promise<ObservabilityTargetView[]>;
    capabilities: () => Promise<ObservabilityProviderCapabilities>;
};
export type PrometheusClient = ReturnType<typeof createPrometheusClient>;
