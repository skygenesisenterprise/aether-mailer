/**
 * Traffic Manager schema.
 *
 * The Traffic Manager keeps three concerns apart, because they answer different
 * questions and come from different collectors:
 *
 * - **Web properties** (`webProperties`): the domains Aether Mailer watches, grouped
 *   by the platform (website, docs, app, api, ...) they belong to.
 * - **Collection sources** (`trafficSources`): where the numbers come from. A
 *   property may be observed by a reverse proxy (Traefik access logs) and/or by
 *   web instrumentation (`traffic.js`), and each source carries its own health.
 * - **Aggregates**: HTTP observability and audience analytics.
 *
 * Granularity is chosen per signal so the tables stay bounded:
 *
 * | table                     | key                                          | resolution |
 * | ------------------------- | -------------------------------------------- | ---------- |
 * | `trafficHttpAggregates`    | property × bucket × status class             | 5 minutes  |
 * | `trafficHttpRoutes`        | property × day × route × status class        | 1 day      |
 * | `trafficAudienceAggregates`| property × bucket × page × referrer × device | 15 minutes |
 * | `trafficAudienceEvents`    | property × bucket × event name               | 15 minutes |
 * | `trafficAudienceSessions`  | property × session id                        | 1 row      |
 *
 * Raw requests and raw audience events are never stored: the collectors
 * aggregate on ingest, so retention is a `DELETE` per table instead of a
 * compaction job over unbounded rows. Sub-minute HTTP resolution, sub-minute
 * audience resolution and per-country breakdowns are the thresholds that would
 * justify a coarser/columnar store later; they are documented, not anticipated.
 */
export declare const trafficSourceType: import("drizzle-orm/pg-core").PgEnum<["traefik", "web-instrumentation", "external"]>;
/**
 * Source health as shown in the dashboard. `not-configured` and `unavailable`
 * are real states, not errors: the page renders them instead of inventing a zero
 * value.
 */
export declare const trafficSourceStatus: import("drizzle-orm/pg-core").PgEnum<["active", "degraded", "not-configured", "unavailable"]>;
/** HTTP status class. `other` covers 1xx responses and requests that never got one. */
export declare const trafficStatusClass: import("drizzle-orm/pg-core").PgEnum<["2xx", "3xx", "4xx", "5xx", "other"]>;
export declare const trafficDeviceType: import("drizzle-orm/pg-core").PgEnum<["desktop", "mobile", "tablet", "unknown"]>;
/**
 * A watched domain, attached to a platform label. Several domains may share a
 * platform (`aether-mailer.com`, `www.aether-mailer.com`), and several platforms may live in
 * the same organization.
 */
export declare const webProperties: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "webProperties";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "webProperties";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "webProperties";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        platform: import("drizzle-orm/pg-core").PgColumn<{
            name: "platform";
            tableName: "webProperties";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        name: import("drizzle-orm/pg-core").PgColumn<{
            name: "name";
            tableName: "webProperties";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        domain: import("drizzle-orm/pg-core").PgColumn<{
            name: "domain";
            tableName: "webProperties";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        matchesSubdomains: import("drizzle-orm/pg-core").PgColumn<{
            name: "matchesSubdomains";
            tableName: "webProperties";
            dataType: "boolean";
            columnType: "PgBoolean";
            data: boolean;
            driverParam: boolean;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        enabled: import("drizzle-orm/pg-core").PgColumn<{
            name: "enabled";
            tableName: "webProperties";
            dataType: "boolean";
            columnType: "PgBoolean";
            data: boolean;
            driverParam: boolean;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "webProperties";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        updatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "updatedAt";
            tableName: "webProperties";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
/** Cursor of an incremental collector (kept so one log line is read once). */
export interface TrafficSourceCursor {
    /** Byte offset already ingested in the source file. */
    offset: number;
    /** Size observed when the cursor was written, used to detect truncation. */
    fileSize: number;
    updatedAt: string;
}
export interface TrafficSourceConfig {
    /** Absolute path of the Traefik access log, when the type is `traefik`. */
    logPath?: string;
    cursor?: TrafficSourceCursor;
    /** Origins allowed to post audience events (owned by the operator). */
    allowedOrigins?: string[];
    /** Provider name, when the type is `external`. */
    provider?: string;
}
/** One collector feeding one property. */
export declare const trafficSources: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "trafficSources";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "trafficSources";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        propertyId: import("drizzle-orm/pg-core").PgColumn<{
            name: "propertyId";
            tableName: "trafficSources";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        type: import("drizzle-orm/pg-core").PgColumn<{
            name: "type";
            tableName: "trafficSources";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "external" | "traefik" | "web-instrumentation";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["traefik", "web-instrumentation", "external"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        status: import("drizzle-orm/pg-core").PgColumn<{
            name: "status";
            tableName: "trafficSources";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "active" | "degraded" | "not-configured" | "unavailable";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["active", "degraded", "not-configured", "unavailable"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        enabled: import("drizzle-orm/pg-core").PgColumn<{
            name: "enabled";
            tableName: "trafficSources";
            dataType: "boolean";
            columnType: "PgBoolean";
            data: boolean;
            driverParam: boolean;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        publicKey: import("drizzle-orm/pg-core").PgColumn<{
            name: "publicKey";
            tableName: "trafficSources";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        config: import("drizzle-orm/pg-core").PgColumn<{
            name: "config";
            tableName: "trafficSources";
            dataType: "json";
            columnType: "PgJsonb";
            data: TrafficSourceConfig;
            driverParam: unknown;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            $type: TrafficSourceConfig;
        }>;
        lastEventAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "lastEventAt";
            tableName: "trafficSources";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        lastAggregatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "lastAggregatedAt";
            tableName: "trafficSources";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        lastError: import("drizzle-orm/pg-core").PgColumn<{
            name: "lastError";
            tableName: "trafficSources";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        lastErrorAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "lastErrorAt";
            tableName: "trafficSources";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "trafficSources";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        updatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "updatedAt";
            tableName: "trafficSources";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
/**
 * HTTP observability totals, one row per five-minute bucket and status class.
 *
 * `latencyBuckets` is a fixed-bin histogram (see `LATENCY_BUCKET_BOUNDS_MS`)
 * plus a final overflow bin. Keeping the histogram instead of raw durations is
 * what lets the API report a p95 without storing every request: it is an
 * approximation bounded by the histogram resolution, and the API labels it as
 * such.
 */
export declare const trafficHttpAggregates: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "trafficHttpAggregates";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "trafficHttpAggregates";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        propertyId: import("drizzle-orm/pg-core").PgColumn<{
            name: "propertyId";
            tableName: "trafficHttpAggregates";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bucketStart: import("drizzle-orm/pg-core").PgColumn<{
            name: "bucketStart";
            tableName: "trafficHttpAggregates";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bucketSeconds: import("drizzle-orm/pg-core").PgColumn<{
            name: "bucketSeconds";
            tableName: "trafficHttpAggregates";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        statusClass: import("drizzle-orm/pg-core").PgColumn<{
            name: "statusClass";
            tableName: "trafficHttpAggregates";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "2xx" | "3xx" | "4xx" | "5xx" | "other";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["2xx", "3xx", "4xx", "5xx", "other"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        requests: import("drizzle-orm/pg-core").PgColumn<{
            name: "requests";
            tableName: "trafficHttpAggregates";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bytesIn: import("drizzle-orm/pg-core").PgColumn<{
            name: "bytesIn";
            tableName: "trafficHttpAggregates";
            dataType: "number";
            columnType: "PgBigInt53";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bytesOut: import("drizzle-orm/pg-core").PgColumn<{
            name: "bytesOut";
            tableName: "trafficHttpAggregates";
            dataType: "number";
            columnType: "PgBigInt53";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        latencyCount: import("drizzle-orm/pg-core").PgColumn<{
            name: "latencyCount";
            tableName: "trafficHttpAggregates";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        latencyMsSum: import("drizzle-orm/pg-core").PgColumn<{
            name: "latencyMsSum";
            tableName: "trafficHttpAggregates";
            dataType: "number";
            columnType: "PgBigInt53";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        latencyMsMax: import("drizzle-orm/pg-core").PgColumn<{
            name: "latencyMsMax";
            tableName: "trafficHttpAggregates";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        latencyBuckets: import("drizzle-orm/pg-core").PgColumn<{
            name: "latencyBuckets";
            tableName: "trafficHttpAggregates";
            dataType: "json";
            columnType: "PgJsonb";
            data: number[];
            driverParam: unknown;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            $type: number[];
        }>;
    };
    dialect: 'pg';
}>;
/**
 * HTTP route ranking, one row per day, route and status class.
 *
 * Routes are the highest-cardinality dimension of HTTP observability, so they
 * are aggregated by day: that is enough to rank the busiest routes and the
 * routes that fail most, without a row per bucket per route.
 */
export declare const trafficHttpRoutes: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "trafficHttpRoutes";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "trafficHttpRoutes";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        propertyId: import("drizzle-orm/pg-core").PgColumn<{
            name: "propertyId";
            tableName: "trafficHttpRoutes";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        dayStart: import("drizzle-orm/pg-core").PgColumn<{
            name: "dayStart";
            tableName: "trafficHttpRoutes";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        route: import("drizzle-orm/pg-core").PgColumn<{
            name: "route";
            tableName: "trafficHttpRoutes";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        statusClass: import("drizzle-orm/pg-core").PgColumn<{
            name: "statusClass";
            tableName: "trafficHttpRoutes";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "2xx" | "3xx" | "4xx" | "5xx" | "other";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["2xx", "3xx", "4xx", "5xx", "other"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        requests: import("drizzle-orm/pg-core").PgColumn<{
            name: "requests";
            tableName: "trafficHttpRoutes";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bytesIn: import("drizzle-orm/pg-core").PgColumn<{
            name: "bytesIn";
            tableName: "trafficHttpRoutes";
            dataType: "number";
            columnType: "PgBigInt53";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bytesOut: import("drizzle-orm/pg-core").PgColumn<{
            name: "bytesOut";
            tableName: "trafficHttpRoutes";
            dataType: "number";
            columnType: "PgBigInt53";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        latencyMsSum: import("drizzle-orm/pg-core").PgColumn<{
            name: "latencyMsSum";
            tableName: "trafficHttpRoutes";
            dataType: "number";
            columnType: "PgBigInt53";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        latencyMsMax: import("drizzle-orm/pg-core").PgColumn<{
            name: "latencyMsMax";
            tableName: "trafficHttpRoutes";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
/** Audience page-views, aggregated by bucket × page × referrer × device. */
export declare const trafficAudienceAggregates: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "trafficAudienceAggregates";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "trafficAudienceAggregates";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        propertyId: import("drizzle-orm/pg-core").PgColumn<{
            name: "propertyId";
            tableName: "trafficAudienceAggregates";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bucketStart: import("drizzle-orm/pg-core").PgColumn<{
            name: "bucketStart";
            tableName: "trafficAudienceAggregates";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bucketSeconds: import("drizzle-orm/pg-core").PgColumn<{
            name: "bucketSeconds";
            tableName: "trafficAudienceAggregates";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        path: import("drizzle-orm/pg-core").PgColumn<{
            name: "path";
            tableName: "trafficAudienceAggregates";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        referrerHost: import("drizzle-orm/pg-core").PgColumn<{
            name: "referrerHost";
            tableName: "trafficAudienceAggregates";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        deviceType: import("drizzle-orm/pg-core").PgColumn<{
            name: "deviceType";
            tableName: "trafficAudienceAggregates";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "desktop" | "mobile" | "tablet" | "unknown";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["desktop", "mobile", "tablet", "unknown"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        pageviews: import("drizzle-orm/pg-core").PgColumn<{
            name: "pageviews";
            tableName: "trafficAudienceAggregates";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
/**
 * One row per session, written the first time a session id is seen.
 *
 * Sessions are counted from this table and unique visitors from
 * `count(DISTINCT visitorId)` over the same range. Both identifiers are random
 * values generated in the browser and stored client-side: no fingerprinting, no
 * IP address and no raw user agent is stored.
 */
export declare const trafficAudienceSessions: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "trafficAudienceSessions";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        propertyId: import("drizzle-orm/pg-core").PgColumn<{
            name: "propertyId";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        sessionId: import("drizzle-orm/pg-core").PgColumn<{
            name: "sessionId";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        visitorId: import("drizzle-orm/pg-core").PgColumn<{
            name: "visitorId";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        dayBucket: import("drizzle-orm/pg-core").PgColumn<{
            name: "dayBucket";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        startedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "startedAt";
            tableName: "trafficAudienceSessions";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        deviceType: import("drizzle-orm/pg-core").PgColumn<{
            name: "deviceType";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "desktop" | "mobile" | "tablet" | "unknown";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["desktop", "mobile", "tablet", "unknown"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        referrerHost: import("drizzle-orm/pg-core").PgColumn<{
            name: "referrerHost";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        entryPath: import("drizzle-orm/pg-core").PgColumn<{
            name: "entryPath";
            tableName: "trafficAudienceSessions";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        pageviews: import("drizzle-orm/pg-core").PgColumn<{
            name: "pageviews";
            tableName: "trafficAudienceSessions";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
/** Explicitly instrumented audience events, aggregated by bucket × name. */
export declare const trafficAudienceEvents: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "trafficAudienceEvents";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "trafficAudienceEvents";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        propertyId: import("drizzle-orm/pg-core").PgColumn<{
            name: "propertyId";
            tableName: "trafficAudienceEvents";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bucketStart: import("drizzle-orm/pg-core").PgColumn<{
            name: "bucketStart";
            tableName: "trafficAudienceEvents";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        bucketSeconds: import("drizzle-orm/pg-core").PgColumn<{
            name: "bucketSeconds";
            tableName: "trafficAudienceEvents";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        name: import("drizzle-orm/pg-core").PgColumn<{
            name: "name";
            tableName: "trafficAudienceEvents";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        count: import("drizzle-orm/pg-core").PgColumn<{
            name: "count";
            tableName: "trafficAudienceEvents";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: 'pg';
}>;
export declare const webPropertiesRelations: import("drizzle-orm").Relations<"webProperties", {
    organization: import("drizzle-orm").One<"organization", true>;
    sources: import("drizzle-orm").Many<"trafficSources">;
}>;
export declare const trafficSourcesRelations: import("drizzle-orm").Relations<"trafficSources", {
    property: import("drizzle-orm").One<"webProperties", true>;
}>;
export type WebProperty = typeof webProperties.$inferSelect;
export type NewWebProperty = typeof webProperties.$inferInsert;
export type TrafficSource = typeof trafficSources.$inferSelect;
export type NewTrafficSource = typeof trafficSources.$inferInsert;
export type TrafficHttpAggregate = typeof trafficHttpAggregates.$inferSelect;
export type NewTrafficHttpAggregate = typeof trafficHttpAggregates.$inferInsert;
export type TrafficHttpRoute = typeof trafficHttpRoutes.$inferSelect;
export type TrafficAudienceAggregate = typeof trafficAudienceAggregates.$inferSelect;
export type TrafficAudienceSession = typeof trafficAudienceSessions.$inferSelect;
export type TrafficAudienceEvent = typeof trafficAudienceEvents.$inferSelect;
export type TrafficSourceType = (typeof trafficSourceType.enumValues)[number];
export type TrafficSourceStatus = (typeof trafficSourceStatus.enumValues)[number];
export type TrafficStatusClass = (typeof trafficStatusClass.enumValues)[number];
export type TrafficDeviceType = (typeof trafficDeviceType.enumValues)[number];
