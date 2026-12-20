import { type TrafficSource, type TrafficSourceConfig, type TrafficSourceStatus, type TrafficSourceType, type WebProperty } from "../db/schema/index.js";
import { type AudienceIngestPayload } from "../utils/traffic/audience.js";
/**
 * Traffic Manager service.
 *
 * Two collectors feed the same model:
 *
 * - `ingestTraefikAccessLog` reads the reverse proxy access log **once per log
 *   file** (several watched domains usually share one Traefik log) and keeps a
 *   byte cursor on every source so a line is read once. Aggregates are written
 *   as `stored + incoming` inside a transaction, which makes a re-run over the
 *   same window a no-op.
 * - `ingestAudienceEvents` accepts the small batches posted by `traffic.js`,
 *   validates them, resolves the source by its public key and aggregates them.
 *
 * Nothing here stores a raw request, a request body, a header, a cookie, a
 * referrer URL or an IP address: only normalised aggregates and counters.
 */
/**
 * Audience aggregation resolution, in seconds (fifteen minutes).
 *
 * Coarser than the HTTP buckets because the audience key is multidimensional
 * (page × referrer × device): fifteen minutes keeps the "last hour" view useful
 * (four points) while bounding the row growth of a page × referrer × device
 * cross product.
 */
export declare const AUDIENCE_BUCKET_SECONDS = 900;
/** Errors the API layer maps to tRPC error codes. */
export type TrafficErrorCode = "PROPERTY_NOT_FOUND" | "PROPERTY_DOMAIN_INVALID" | "PROPERTY_DOMAIN_EXISTS" | "SOURCE_NOT_FOUND" | "SOURCE_DISABLED" | "ORIGIN_NOT_ALLOWED" | "AUDIENCE_INGEST_DISABLED";
export declare class TrafficServiceError extends Error {
    readonly code: TrafficErrorCode;
    constructor(code: TrafficErrorCode, message: string);
}
/** Operator-tunable settings of the Traffic Manager, documented in `.env.example`. */
export declare const getTrafficRuntimeConfig: () => {
    /** HTTP aggregate resolution, in seconds. */
    bucketSeconds: number;
    /** Bounds of one collector run, so a huge log cannot stall the app. */
    maxEventsPerRun: number;
    maxBytesPerRun: number;
    /** Retention of the aggregate tables, in days. */
    httpRetentionDays: number;
    audienceRetentionDays: number;
    /** A source with no reception for that long is reported as degraded. */
    staleAfterMinutes: number;
    /** `TRAFFIC_AUDIENCE_INGEST=false` refuses every audience event. */
    audienceIngestEnabled: boolean;
    defaultTraefikLogPath: string;
};
export declare const generateTrafficPublicKey: () => string;
export interface TrafficPropertyWithSources extends WebProperty {
    sources: TrafficSource[];
}
/**
 * Properties of an organization with their sources.
 *
 * Two explicit queries instead of the relational API: the collectors are also
 * loaded by long-lived processes (Next.js dev server, scheduled worker) where a
 * relation registry cached from before a deployment must never make a new table
 * invisible. Selecting from the imported table objects keeps the query correct
 * whatever the surrounding module cache holds.
 */
export declare const listTrafficProperties: (organizationId: string) => Promise<TrafficPropertyWithSources[]>;
export declare const findTrafficProperty: (organizationId: string, propertyId: string) => Promise<TrafficPropertyWithSources>;
export interface CreateTrafficPropertyInput {
    organizationId: string;
    platform: string;
    name?: string;
    domain: string;
    matchesSubdomains?: boolean;
    /** Source created alongside the property. Defaults to the Traefik collector. */
    sourceType?: TrafficSourceType;
    logPath?: string;
    allowedOrigins?: string[];
}
export declare const createTrafficProperty: (input: CreateTrafficPropertyInput) => Promise<TrafficPropertyWithSources>;
export interface UpdateTrafficPropertyInput {
    organizationId: string;
    propertyId: string;
    name?: string;
    platform?: string;
    matchesSubdomains?: boolean;
    enabled?: boolean;
}
export declare const updateTrafficProperty: (input: UpdateTrafficPropertyInput) => Promise<TrafficPropertyWithSources>;
export declare const deleteTrafficProperty: (organizationId: string, propertyId: string) => Promise<void>;
export interface UpsertTrafficSourceInput {
    organizationId: string;
    propertyId: string;
    type: TrafficSourceType;
    enabled?: boolean;
    logPath?: string | null;
    allowedOrigins?: string[] | null;
    /** Issue a fresh public key (invalidates the previously installed script). */
    rotatePublicKey?: boolean;
}
export declare const upsertTrafficSource: (input: UpsertTrafficSourceInput) => Promise<TrafficSource>;
/**
 * The four web properties of an SGE instance, declared with the sources Aether Mailer
 * knows how to feed. Declaring a property only says "we watch this domain":
 * every source starts in `not-configured`, and the dashboard keeps showing the
 * absence of data until a collector actually receives something.
 */
export declare const RECOMMENDED_SGE_PROPERTIES: readonly [{
    readonly platform: "website";
    readonly domain: "aether-mailer.com";
    readonly name: "Aether Mailer Website";
}, {
    readonly platform: "docs";
    readonly domain: "docs.aether-mailer.com";
    readonly name: "Aether Mailer Docs";
}, {
    readonly platform: "app";
    readonly domain: "app.aether-mailer.com";
    readonly name: "Aether Mailer Cloud";
}, {
    readonly platform: "api";
    readonly domain: "api.aether-mailer.com";
    readonly name: "Aether Mailer API";
}];
export declare const declareRecommendedProperties: (organizationId: string) => Promise<{
    created: number;
    existing: number;
}>;
export interface TraefikIngestSourceReport {
    sourceId: string;
    propertyId: string;
    domain: string;
    logPath: string;
    status: TrafficSourceStatus;
    eventsAccepted: number;
    /** Requests whose host is not watched by any property. */
    eventsUnmatched: number;
    invalidLines: number;
    droppedBytes: number;
    truncatedFile: boolean;
    error: string | null;
}
export interface TraefikIngestReport {
    sources: TraefikIngestSourceReport[];
    eventsAccepted: number;
    eventsUnmatched: number;
    propertiesTouched: number;
    ranAt: string;
}
/**
 * Run the Traefik collector.
 *
 * Without `organizationId` the run covers every enabled Traefik source (that is
 * what the scheduled job does); with it, only that organization's sources (that
 * is what the "Collect now" button does). Sources sharing a log file are served
 * by a single read, and each keeps its own cursor.
 */
export declare const ingestTraefikAccessLog: (options?: {
    organizationId?: string;
    maxEvents?: number;
    maxBytes?: number;
}) => Promise<TraefikIngestReport>;
export interface AudienceIngestInput {
    payload: AudienceIngestPayload;
    /** `Origin` header of the ingest request. */
    origin?: string | null;
    /** `User-Agent` header, reduced to a device category and then discarded. */
    userAgent?: string | null;
    now?: Date;
}
export interface AudienceIngestResult {
    propertyId: string;
    sourceId: string;
    pageviews: number;
    events: number;
    newSessions: number;
    /** Events dropped because they carried no usable path or name. */
    dropped: number;
}
/** Resolve a public instrumentation key to its enabled source and property. */
export declare const findAudienceSourceByPublicKey: (publicKey: string) => Promise<{
    id: string;
    propertyId: string;
    type: "external" | "traefik" | "web-instrumentation";
    status: "active" | "degraded" | "not-configured" | "unavailable";
    enabled: boolean;
    publicKey: string | null;
    config: TrafficSourceConfig;
    lastEventAt: Date | null;
    lastAggregatedAt: Date | null;
    lastError: string | null;
    lastErrorAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    property: {
        id: string;
        organizationId: string;
        platform: string;
        name: string;
        domain: string;
        matchesSubdomains: boolean;
        enabled: boolean;
        createdAt: Date;
        updatedAt: Date;
    };
}>;
/**
 * Validate the origin of an ingest request.
 *
 * A public key is public by construction (it ships in the site's HTML), so the
 * real protection is here: when the source declares `allowedOrigins`, only those
 * origins may post. When it does not, the property's own domain and its
 * sub-domains are accepted, which covers the SGE sites without extra
 * configuration.
 */
export declare const isAudienceOriginAllowed: (options: {
    origin: string | null | undefined;
    allowedOrigins: string[] | undefined;
    propertyDomain: string;
}) => boolean;
export declare const ingestAudienceEvents: (input: AudienceIngestInput) => Promise<AudienceIngestResult>;
export interface TrafficRetentionReport {
    httpAggregates: number;
    httpRoutes: number;
    audienceAggregates: number;
    audienceEvents: number;
    audienceSessions: number;
    httpRetentionDays: number;
    audienceRetentionDays: number;
    ranAt: string;
}
/**
 * Delete aggregates older than the configured retention.
 *
 * Raw requests are not stored, so this is the whole retention story: one
 * `DELETE` per table, run by the scheduled job. Both windows are environment
 * driven (`TRAFFIC_HTTP_RETENTION_DAYS`, `TRAFFIC_AUDIENCE_RETENTION_DAYS`) and
 * surfaced on the page so an operator can see the policy that applies.
 */
export declare const runTrafficRetention: (options?: {
    now?: Date;
}) => Promise<TrafficRetentionReport>;
/** Most recent reception across the organization's sources. */
export declare const lastTrafficEventAt: (organizationId: string) => Promise<Date | null>;
