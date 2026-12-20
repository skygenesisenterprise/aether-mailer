import { type TrafficSource } from "../db/schema/index.js";
import { type TrafficPropertyWithSources } from "./traffic.js";
/**
 * Read-side of the Traffic Manager.
 *
 * Everything the dashboard shows is aggregated in SQL or from small grouped
 * result sets — never by shipping raw events to the browser. Each report also
 * carries enough metadata for the page to distinguish "no data on this period"
 * from "source not configured" and "collector down", instead of rendering a
 * zero that would be a lie.
 */
export type TrafficRangePreset = "1h" | "24h" | "7d" | "30d" | "custom";
/** A single query never spans more than three months. */
export declare const MAX_TRAFFIC_RANGE_DAYS = 90;
export interface TrafficRangeInput {
    preset?: TrafficRangePreset;
    /** ISO 8601, required with the `custom` preset. */
    from?: string;
    to?: string;
}
export interface ResolvedTrafficRange {
    from: Date;
    to: Date;
    /** Interval chosen for the HTTP series, in seconds. */
    intervalSeconds: number;
    previousFrom: Date;
    previousTo: Date;
}
export declare class TrafficRangeError extends Error {
    constructor(message: string);
}
/**
 * Resolve a preset (or a custom window) into the concrete dates the queries use,
 * plus the comparison window of the same length immediately before it.
 */
export declare const resolveTrafficRange: (input?: TrafficRangeInput, now?: Date) => ResolvedTrafficRange;
export type TrafficSectionState = "ok" | "partial" | "no-data" | "not-configured" | "unavailable";
export interface TrafficSectionAvailability {
    state: TrafficSectionState;
    /** Short, user-facing explanations of the state. */
    reasons: string[];
}
export interface TrafficScope {
    organizationId: string;
    from: Date;
    to: Date;
    properties: TrafficPropertyWithSources[];
    propertyIds: string[];
}
export interface TrafficScopeInput {
    organizationId: string;
    from: Date;
    to: Date;
    /** Restrict to specific properties (a domain selected in the UI). */
    propertyIds?: string[];
    /** Restrict to a platform (`website`, `docs`, ...). */
    platform?: string;
}
export declare const resolveTrafficScope: (input: TrafficScopeInput) => Promise<TrafficScope>;
export interface HttpSummary {
    requests: number;
    errors: number;
    /** Percentage of 4xx + 5xx over all requests, `null` when there is none. */
    errorRate: number | null;
    bytesIn: number;
    bytesOut: number;
    /** Approximate p95 built from the stored latency histogram. */
    p95Ms: number | null;
    avgMs: number | null;
    maxMs: number | null;
    latencySamples: number;
}
export interface AudienceSummary {
    pageviews: number;
    sessions: number;
    visitors: number;
}
export interface TrafficOverview {
    range: {
        from: string;
        to: string;
        intervalSeconds: number;
        /** Buckets the chart should draw (used to render empty periods). */
        expectedPoints: number;
    };
    http: HttpSummary & {
        availability: TrafficSectionAvailability;
        /** Latency percentiles are approximated from a histogram. */
        latencyApproximated: true;
    };
    audience: AudienceSummary & {
        availability: TrafficSectionAvailability;
    };
    /** Same metrics over the immediately preceding window, `null` without data. */
    previous: {
        http: {
            requests: number;
            errors: number;
        } | null;
        audience: AudienceSummary | null;
    };
    lastEventAt: string | null;
    retention: {
        httpDays: number;
        audienceDays: number;
    };
    generatedAt: string;
}
export declare const getTrafficOverview: (input: {
    organizationId: string;
    range: ResolvedTrafficRange;
    propertyIds?: string[];
    platform?: string;
    compare?: boolean;
}) => Promise<TrafficOverview>;
export interface TrafficTimeseriesPoint {
    bucket: string;
    requests: number;
    errors: number;
    pageviews: number;
    sessions: number;
    visitors: number;
}
export interface TrafficTimeseries {
    intervalSeconds: number;
    points: TrafficTimeseriesPoint[];
}
/**
 * HTTP and audience series on a single, aligned axis.
 *
 * The interval is widened to the audience resolution when the audience series is
 * asked for, so both lines describe the same buckets instead of pretending an
 * hourly counter has a five-minute resolution.
 */
export declare const getTrafficTimeseries: (input: {
    organizationId: string;
    range: ResolvedTrafficRange;
    propertyIds?: string[];
    platform?: string;
    includeHttp?: boolean;
    includeAudience?: boolean;
}) => Promise<TrafficTimeseries>;
export interface HttpStatusBreakdown {
    statusClass: string;
    requests: number;
    share: number;
}
export interface HttpDomainBreakdown {
    propertyId: string;
    platform: string;
    domain: string;
    requests: number;
    errors: number;
    bytesIn: number;
    bytesOut: number;
}
export interface HttpRouteRow {
    route: string;
    requests: number;
    errors: number;
    errorRate: number | null;
    bytesOut: number;
    avgMs: number | null;
    maxMs: number | null;
}
export interface HttpReport {
    statusBreakdown: HttpStatusBreakdown[];
    domains: HttpDomainBreakdown[];
    topRoutes: HttpRouteRow[];
    topErrorRoutes: HttpRouteRow[];
    /** Information a reverse proxy access log simply does not carry. */
    unavailable: {
        metric: string;
        reason: string;
    }[];
}
export declare const getHttpReport: (input: {
    organizationId: string;
    range: ResolvedTrafficRange;
    propertyIds?: string[];
    platform?: string;
    limit?: number;
}) => Promise<HttpReport>;
export interface AudienceReport {
    topPages: {
        path: string;
        pageviews: number;
    }[];
    referrers: {
        referrerHost: string;
        pageviews: number;
    }[];
    devices: {
        deviceType: string;
        pageviews: number;
        share: number;
    }[];
    events: {
        name: string;
        count: number;
    }[];
    series: TrafficTimeseriesPoint[];
    /** How each number is produced, so the page can document them once. */
    methods: {
        metric: string;
        definition: string;
    }[];
    availability: TrafficSectionAvailability;
    unavailable: {
        metric: string;
        reason: string;
    }[];
}
export declare const getAudienceReport: (input: {
    organizationId: string;
    range: ResolvedTrafficRange;
    propertyIds?: string[];
    platform?: string;
    limit?: number;
}) => Promise<AudienceReport>;
export interface TrafficSourceHealth {
    sourceId: string;
    propertyId: string;
    platform: string;
    domain: string;
    propertyName: string;
    propertyEnabled: boolean;
    type: TrafficSource["type"];
    enabled: boolean;
    /** Status persisted by the collector. */
    status: TrafficSource["status"];
    /** Status derived from freshness, which is what the page shows. */
    derivedStatus: TrafficSource["status"];
    lastEventAt: string | null;
    lastAggregatedAt: string | null;
    lastError: string | null;
    lastErrorAt: string | null;
    /** Minutes since the last reception, `null` when there was none. */
    lagMinutes: number | null;
    publicKey: string | null;
    logPath: string | null;
    warnings: string[];
}
export declare const getTrafficSourceHealth: (input: {
    organizationId: string;
    propertyIds?: string[];
    platform?: string;
    now?: Date;
}) => Promise<TrafficSourceHealth[]>;
/** Platforms currently declared, used by the header filter. */
export declare const listTrafficPlatforms: (organizationId: string) => Promise<string[]>;
