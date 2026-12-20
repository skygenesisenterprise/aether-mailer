/**
 * Address classification shared by the server and the web client.
 *
 * This module intentionally avoids Node built-ins (`node:net`), because the
 * domain/server-console components import it from the browser bundle, and
 * Turbopack cannot chunk external Node modules into a client chunk.
 */
/**
 * Where an address lives. `private`, `unique-local`, `link-local` and `loopback`
 * never exist on the public internet; `public` is routable from anywhere.
 */
export type IpAddressScope = "public" | "private" | "loopback" | "link-local" | "unique-local";
export interface IpAddressCandidate {
    address: string;
    scope: IpAddressScope;
}
export declare const isValidIpAddress: (address: string) => boolean;
/**
 * Classifies an address so the UI can tell the user whether the address they
 * declare is reachable only inside their network (RFC 1918, RFC 4193, loopback
 * or link-local) or from the public internet.
 */
export declare const classifyIpAddress: (address: string) => IpAddressScope;
export declare const describeIpScope: (scope: IpAddressScope) => string;
/** Private/loopback/link-local addresses only resolve inside the network. */
export declare const isLocalIpScope: (scope: IpAddressScope) => boolean;
/**
 * De-duplicates and orders candidate addresses so the machine's LAN address is
 * offered before its public or link-local ones.
 */
export declare const sortIpCandidates: (addresses: string[]) => IpAddressCandidate[];
