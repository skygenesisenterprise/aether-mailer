/**
 * Typed errors for the Prometheus/Grafana connectors.
 *
 * Messages are safe to surface in the console: credentials and tokens are
 * redacted, hosts stay visible for troubleshooting. `retryable` tells the
 * console whether a retry button makes sense.
 */
export type ObservabilityErrorCategory = "auth" | "network" | "timeout" | "invalid_response" | "unsupported" | "unknown";
export declare class ObservabilityError extends Error {
    readonly category: ObservabilityErrorCategory;
    readonly backend: "prometheus" | "grafana";
    readonly retryable: boolean;
    readonly statusCode?: number;
    constructor({ category, backend, message, statusCode, cause, }: {
        category: ObservabilityErrorCategory;
        backend: "prometheus" | "grafana";
        message: string;
        statusCode?: number;
        cause?: unknown;
    });
}
/** Normalize fetch/HTTP failures into redacted connector errors. */
export declare const normalizeConnectorError: (error: unknown, backend: "prometheus" | "grafana", timeoutMs: number) => ObservabilityError;
