import { z } from "zod";
/**
 * Contract of the web instrumentation (`traffic.js` → `POST /api/traffic/events`).
 *
 * The payload is deliberately tiny and strict: unknown keys are rejected, so a
 * site cannot smuggle extra personal data into the collector by hoping the
 * server ignores it. What the browser may send is limited to what the Traffic
 * Manager actually reports:
 *
 * - a page view or an explicit event name (never an arbitrary property bag);
 * - the path, normalised server-side;
 * - the referrer, reduced to its host and dropped when it is internal;
 * - two random identifiers (session, visitor) generated and stored client-side.
 *
 * The device category is **derived on the server** from the `User-Agent` of the
 * ingest request and the raw header is never stored — the browser does not send
 * one at all.
 */
export declare const MAX_AUDIENCE_EVENTS_PER_REQUEST = 20;
export declare const MAX_AUDIENCE_PAYLOAD_BYTES: number;
export declare const audienceEventSchema: z.ZodObject<{
    type: z.ZodEnum<{
        event: "event";
        pageview: "pageview";
    }>;
    path: z.ZodOptional<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
    referrer: z.ZodOptional<z.ZodString>;
    sessionId: z.ZodString;
    visitorId: z.ZodString;
    timestamp: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const audienceIngestPayloadSchema: z.ZodObject<{
    publicKey: z.ZodString;
    events: z.ZodArray<z.ZodObject<{
        type: z.ZodEnum<{
            event: "event";
            pageview: "pageview";
        }>;
        path: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        referrer: z.ZodOptional<z.ZodString>;
        sessionId: z.ZodString;
        visitorId: z.ZodString;
        timestamp: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AudienceIngestPayload = z.infer<typeof audienceIngestPayloadSchema>;
export type AudienceEventInput = z.infer<typeof audienceEventSchema>;
/** One scored audience event, ready to be written as an aggregate. */
export interface NormalizedAudienceEvent {
    kind: "pageview" | "event";
    /** Normalised page path (page views) or event name (explicit events). */
    path: string;
    name: string;
    referrerHost: string;
    timestamp: Date;
    sessionId: string;
    visitorId: string;
}
/**
 * Normalise validated events, dropping the events that cannot produce a useful
 * aggregate: an event without a name, or a page view without a path.
 *
 * `siteHost` is the property domain: a referrer pointing at the site itself is
 * an internal navigation, not an acquisition source, so it is stored as an
 * empty referrer rather than inflating the "direct/internal" bucket with the
 * site's own host.
 */
export declare const normalizeAudienceEvents: (payload: AudienceIngestPayload, options?: {
    now?: Date;
    siteHost?: string;
}) => NormalizedAudienceEvent[];
/** Cheap pre-validation: reject oversized bodies before parsing JSON. */
export declare const isAudiencePayloadSizeAcceptable: (rawBody: string | null | undefined) => boolean;
