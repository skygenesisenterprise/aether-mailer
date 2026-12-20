import type { TrafficDeviceType, TrafficStatusClass } from "../../db/schema/traffic.js";
/**
 * Normalisation layer of the HTTP observability pipeline.
 *
 * A Traefik access log line carries far more than the Traffic Manager is
 * allowed to keep. This module is the single place where a line is turned into
 * the small, privacy-safe shape the rest of the pipeline works with:
 *
 * - the client address, the client port, the router/service internals and every
 *   header are dropped on parse;
 * - the query string and fragment are dropped from the request path, so tokens
 *   and secrets never reach the aggregates;
 * - path identifiers (ids, uuids, hashes, long tokens) are collapsed so the
 *   route ranking stays meaningful without storing the raw URL.
 *
 * Everything here is pure and synchronous: the collector, the API and the tests
 * all share it, and none of them need a database to run it.
 */
/** Fields the pipeline keeps from a Traefik access log entry. */
export interface TrafficHttpEvent {
    /** `StartUTC` of the request. */
    timestamp: Date;
    /** Normalised request host (lowercase, no port). */
    host: string;
    /** Normalised route, without query string nor fragment. */
    route: string;
    method: string;
    status: number;
    statusClass: TrafficStatusClass;
    /** Request body size (`RequestContentSize`). */
    bytesIn: number;
    /** Response body size (`DownstreamContentSize`). */
    bytesOut: number;
    /** Total request duration (`Duration`, converted from nanoseconds). */
    durationMs: number;
    /** `ServiceName`, used to recognise Aether Mailer's own control plane. */
    serviceName: string | null;
    protocol: string | null;
}
/** Result of parsing a chunk of access log. */
export interface ParsedTrafficLog {
    events: TrafficHttpEvent[];
    /** Lines that were not usable: truncated by rotation, empty or malformed. */
    invalidLines: number;
}
/** The Traefik service name of Aether Mailer's own dashboard, when observed locally. */
export declare const AETHER_MAILER_SERVICE_NAME = "aether-mailer-service-app@file";
/**
 * Drop the query string and the fragment. Anything after `?` may carry an
 * access token, an email address or a search query, none of which belongs in an
 * aggregate key.
 */
export declare const stripQueryAndHash: (rawPath: string) => string;
/**
 * Collapse a request path into a stable route used as an aggregate key.
 *
 * The route is lower-cased on purpose: `/Dashboard` and `/dashboard` are the
 * same destination for traffic reporting, and merging them keeps the ranking
 * readable. Static assets are grouped by extension so an application does not
 * flood the ranking with one row per bundle.
 */
export declare const normalizeRoute: (rawPath: string | null | undefined) => string;
/** Lowercase host without port, IPv6 brackets nor trailing dot. */
export declare const normalizeHost: (host: string | null | undefined) => string;
/** Host of a referrer URL, or `""` when there is none/unparseable. */
export declare const referrerHostOf: (referrer: string | null | undefined) => string;
/** HTTP status class used as an aggregate key. */
export declare const statusClassOf: (status: number) => TrafficStatusClass;
/**
 * Coarse device category derived from the `User-Agent` header.
 *
 * The user agent string itself is never stored: it is reduced to four values on
 * ingest and the raw value is discarded with the rest of the headers. This is
 * category counting, not device identification — no fingerprinting involved.
 */
export declare const deviceTypeOf: (userAgent: string | null | undefined) => TrafficDeviceType;
/**
 * Parse one access log line into a normalised event.
 *
 * Returns `null` for anything that is not a complete Traefik JSON entry: a line
 * truncated by log rotation, a plain-text line, or an entry missing its start
 * time. Partial records are dropped rather than guessed at.
 */
export declare const parseTraefikAccessLogLine: (line: string) => TrafficHttpEvent | null;
/**
 * Parse a chunk of access log.
 *
 * `maxEvents` bounds the work done by a single ingestion run so a huge log file
 * cannot stall the dashboard; the caller keeps its cursor on the lines actually
 * consumed.
 */
export declare const parseTraefikAccessLog: (raw: string | null | undefined, options?: {
    maxEvents?: number;
}) => ParsedTrafficLog;
/** A property usable for domain resolution, without touching the database. */
export interface ResolvableProperty {
    id: string;
    domain: string;
    matchesSubdomains: boolean;
}
/**
 * Resolve a request host to the property that owns it.
 *
 * Exact domain first, then the longest matching parent domain when sub-domains
 * are allowed, so `docs.aether-mailer.com` wins over a declared `aether-mailer.com` when
 * both are watched separately.
 */
export declare const resolvePropertyId: (host: string, properties: readonly ResolvableProperty[]) => string | undefined;
/** Bucket size used by the collectors: five minutes. */
export declare const DEFAULT_BUCKET_SECONDS = 300;
/**
 * Floor a timestamp to the start of its aggregation bucket.
 *
 * Buckets are aligned on Unix time so every collector — whatever process or
 * restart produced it — writes the same key for the same instant.
 */
export declare const bucketStartFor: (date: Date, bucketSeconds?: number) => Date;
/** UTC day (`YYYY-MM-DD`) of a timestamp, used for session retention. */
export declare const dayBucketOf: (date: Date) => string;
