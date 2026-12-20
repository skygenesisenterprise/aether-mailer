import { redactSecrets } from "../../utils/security/redact.js";
import { validateObservabilityBackendUrl } from "./backend-validation.js";
import { normalizeConnectorError, ObservabilityError } from "./errors.js";
export const PROMETHEUS_TIMEOUT_MS = 15_000;
export const PROMETHEUS_STALE_THRESHOLD_SECONDS = 120;
const authHeaders = (auth) => {
    if (auth.kind === "bearer")
        return { Authorization: `Bearer ${auth.token}` };
    if (auth.kind === "basic") {
        const encoded = Buffer.from(`${auth.username}:${auth.password}`).toString("base64");
        return { Authorization: `Basic ${encoded}` };
    }
    return {};
};
/**
 * Minimal Prometheus HTTP adapter (reads only, no Grafana dependency).
 *
 * - Base URL is validated configuration-time (SSRF guard).
 * - Every request carries an explicit timeout; no unbounded waits.
 * - Errors are typed and redacted — tokens never leak into messages.
 */
export const createPrometheusClient = (options) => {
    const baseUrl = validateObservabilityBackendUrl(options.baseUrl, "prometheus", { allowPrivateNetworks: options.allowPrivateNetworks ?? true });
    const auth = options.auth ?? { kind: "none" };
    const timeoutMs = options.timeoutMs ?? PROMETHEUS_TIMEOUT_MS;
    const request = async (path, params) => {
        const url = new URL(`${baseUrl}${path}`);
        for (const [key, value] of Object.entries(params ?? {})) {
            url.searchParams.set(key, value);
        }
        let response;
        try {
            response = await fetch(url.toString(), {
                headers: { Accept: "application/json", ...authHeaders(auth) },
                signal: AbortSignal.timeout(timeoutMs),
            });
        }
        catch (error) {
            throw normalizeConnectorError(error, "prometheus", timeoutMs);
        }
        if (response.status === 401 || response.status === 403) {
            throw new ObservabilityError({
                category: "auth",
                backend: "prometheus",
                message: "The prometheus backend rejected the credentials.",
                statusCode: response.status,
            });
        }
        if (!response.ok) {
            throw new ObservabilityError({
                category: "network",
                backend: "prometheus",
                message: `The prometheus backend answered with HTTP ${response.status}.`,
                statusCode: response.status,
            });
        }
        try {
            return (await response.json());
        }
        catch (error) {
            throw new ObservabilityError({
                category: "invalid_response",
                backend: "prometheus",
                message: "The prometheus backend returned an unreadable response.",
                cause: error,
            });
        }
    };
    const toSamples = (values) => (values ?? []).map(([timestamp, raw]) => {
        const parsed = Number.parseFloat(raw);
        return {
            timestamp: new Date(timestamp * 1000).toISOString(),
            value: Number.isFinite(parsed) ? parsed : null,
        };
    });
    const freshnessOf = (samples) => {
        const times = samples
            .map((sample) => Date.parse(sample.timestamp))
            .filter((time) => Number.isFinite(time))
            .sort((a, b) => a - b);
        return {
            lastScrapeAt: times.length > 0
                ? new Date(times[times.length - 1]).toISOString()
                : null,
            freshnessThresholdSeconds: PROMETHEUS_STALE_THRESHOLD_SECONDS,
        };
    };
    return {
        baseUrl,
        /** Liveness probe (`/-/healthy` returns 200 with an empty body). */
        health: async () => {
            const url = new URL(`${baseUrl}/-/healthy`);
            try {
                const response = await fetch(url.toString(), {
                    headers: { ...authHeaders(auth) },
                    signal: AbortSignal.timeout(timeoutMs),
                });
                return response.ok;
            }
            catch (error) {
                throw normalizeConnectorError(error, "prometheus", timeoutMs);
            }
        },
        queryInstant: async (query, expr) => {
            let body;
            try {
                body = await request("/api/v1/query", {
                    query: expr,
                    ...(query.start ? { time: query.start } : {}),
                });
            }
            catch (error) {
                if (error instanceof ObservabilityError)
                    throw error;
                throw normalizeConnectorError(error, "prometheus", timeoutMs);
            }
            if (body.status !== "success") {
                throw new ObservabilityError({
                    category: "invalid_response",
                    backend: "prometheus",
                    message: "The prometheus backend rejected the instant query.",
                });
            }
            const first = body.data?.result?.[0];
            const samples = first?.value ? toSamples([first.value]) : [];
            return {
                query,
                availability: samples.length > 0 ? "available" : "unavailable",
                samples,
                freshness: freshnessOf(samples),
                ...(samples.length > 0
                    ? {}
                    : { reason: "The query returned no series for this range." }),
            };
        },
        queryRange: async (query, expr) => {
            if (!query.end) {
                throw new ObservabilityError({
                    category: "unsupported",
                    backend: "prometheus",
                    message: "Range queries require an end timestamp.",
                });
            }
            let body;
            try {
                body = await request("/api/v1/query_range", {
                    query: expr,
                    start: query.start,
                    end: query.end,
                    step: query.step ?? "1m",
                });
            }
            catch (error) {
                if (error instanceof ObservabilityError)
                    throw error;
                throw normalizeConnectorError(error, "prometheus", timeoutMs);
            }
            if (body.status !== "success") {
                throw new ObservabilityError({
                    category: "invalid_response",
                    backend: "prometheus",
                    message: "The prometheus backend rejected the range query.",
                });
            }
            const samples = toSamples(body.data?.result?.[0]?.values);
            return {
                query,
                availability: samples.length > 0 ? "available" : "unavailable",
                samples,
                freshness: freshnessOf(samples),
                ...(samples.length > 0
                    ? {}
                    : { reason: "The query returned no series for this range." }),
            };
        },
        targets: async () => {
            const body = await request("/api/v1/targets", {
                state: "active",
            });
            if (body.status !== "success") {
                throw new ObservabilityError({
                    category: "invalid_response",
                    backend: "prometheus",
                    message: "The prometheus backend returned unreadable targets.",
                });
            }
            return (body.data?.activeTargets ?? []).map((target) => {
                const lastScrape = target.lastScrape ?? null;
                const healthy = target.health === "up";
                return {
                    name: target.labels?.job ??
                        target.discoveredLabels?.__metrics_path__ ??
                        "unknown",
                    url: redactSecrets(target.scrapeUrl ?? ""),
                    state: healthy ? "healthy" : "unreachable",
                    lastScrapeAt: lastScrape,
                    lastError: target.lastError ? redactSecrets(target.lastError) : null,
                };
            });
        },
        capabilities: async () => {
            const [healthy, targets] = await Promise.all([
                request("/-/healthy").then(() => true, () => false),
                request("/api/v1/targets", {
                    state: "active",
                }).then(() => true, () => false),
            ]).catch(() => [false, false]);
            return {
                prometheus: healthy,
                grafana: false,
                targets,
                alerts: false,
                rules: false,
                dashboards: false,
                externalLabels: true,
            };
        },
    };
};
