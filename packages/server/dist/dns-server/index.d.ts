/**
 * Minimal authoritative-forwarding DNS server. Names that fall inside a
 * Aether Mailer Internal DNS zone (`dns_zone` rows owned by a `aether-mailer-internal`
 * provider) are answered from `dns_record`; every other name is forwarded to
 * the configured upstream resolvers. That is what makes `gitlab.aether-mailer.lan`
 * resolve for LAN clients while the rest of DNS keeps working.
 */
declare const TYPE_CODES: Record<string, number>;
declare const TYPE_NAMES: Record<number, string>;
export declare function matchesReply(query: Buffer, response: Buffer): boolean;
export interface InternalDnsServerOptions {
    host?: string;
    port?: number;
    enabled?: boolean;
}
/**
 * Starts the UDP and TCP listeners. Binding is best-effort: an unavailable
 * port (for example 53 in a container without the capability) is logged and
 * never crashes the main Aether Mailer server.
 */
export declare const startInternalDnsServer: (options?: InternalDnsServerOptions) => void;
export { TYPE_CODES, TYPE_NAMES };
