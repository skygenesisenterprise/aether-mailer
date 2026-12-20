import type { DnsRecord, DnsRecordInput } from "./types.js";
/**
 * Minimal RFC 1035 zone-file support, shared by the import and export tRPC
 * endpoints. It intentionally covers the record types Aether Mailer manages and the
 * syntax the common providers emit; anything else (SOA, DNSSEC inline data,
 * `$INCLUDE`) is skipped rather than rejected.
 */
type ParsedRecord = Omit<DnsRecordInput, "zoneId">;
/**
 * Parses a zone file into record inputs. The caller supplies the zone name used
 * to resolve `@` and relative names.
 */
export declare const parseZoneFile: (content: string, zoneName: string) => {
    records: ParsedRecord[];
    errors: string[];
};
/** Serializes records into a BIND-style zone file. */
export declare const serializeZoneFile: (zoneName: string, records: DnsRecord[]) => string;
export {};
