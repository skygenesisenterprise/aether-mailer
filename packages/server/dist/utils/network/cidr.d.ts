/**
 * CIDR parsing and validation helpers shared by the network provider layer.
 *
 * VPN providers (WireGuard, Tailscale, OpenVPN) are declarative: a network is
 * described by a CIDR and a set of peers. Before any of that is persisted we
 * need to reject malformed CIDRs, peer addresses outside the network, and
 * overlapping subnets, which is what this module provides.
 *
 * The implementation is dependency-free and pure so it can run on the server
 * and, if needed, inside a worker without pulling in Node built-ins.
 */
export interface ParsedCidr {
    address: bigint;
    prefix: number;
    version: 4 | 6;
}
/**
 * Parses `10.80.0.0/16`, `fd00::/64`, or a bare address treated as a `/32`
 * (IPv4) or `/128` (IPv6) host route. Returns `null` when the input is invalid.
 */
export declare const parseCidr: (cidr: string) => ParsedCidr | null;
export declare const isValidCidr: (cidr: string) => boolean;
export declare const isValidIp: (address: string) => boolean;
/** True when two CIDRs of the same family share any address. */
export declare const cidrOverlaps: (a: string, b: string) => boolean;
/** True when `address` falls inside `cidr` (same address family). */
export declare const isIpInCidr: (address: string, cidr: string) => boolean;
/** Returns the first overlapping pair, or `null` when every subnet is disjoint. */
export declare const findOverlappingCidr: (cidrs: string[]) => [string, string] | null;
