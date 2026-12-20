/**
 * Port-mapping validation shared by the API and runtime builders.
 *
 * Docker/Swarm accept a list of mappings but their internal maps are keyed by
 * published port + protocol: a configuration with two entries for the same
 * `publishedPort`/`protocol` pair silently keeps only one of them. We reject
 * that configuration up front instead of letting the runtime override a mapping
 * the operator configured explicitly.
 */
export type PortProtocol = "tcp" | "udp";
export interface PortMapping {
    publishedPort: number;
    targetPort: number;
    protocol: PortProtocol;
}
export interface PortConflict {
    type: "invalid-range" | "duplicate-published-port" | "duplicate-mapping";
    message: string;
    field: "publishedPort" | "targetPort";
}
export declare const isValidPortNumber: (port: number) => boolean;
/**
 * Returns the first blocking conflict between a candidate mapping and the
 * mappings already attached to the same service, or `null` when the candidate
 * can be applied without ambiguity.
 */
export declare const findPortConflict: (candidate: PortMapping, existing: readonly PortMapping[]) => PortConflict | null;
/**
 * Normalizes a list of persisted mappings before handing them to a runtime
 * builder. Invalid or conflicting entries are dropped rather than silently
 * overwriting each other; callers should validate at write time so this is only
 * a defensive second line.
 */
export declare const normalizePortMappings: <T extends PortMapping>(mappings: readonly T[]) => T[];
