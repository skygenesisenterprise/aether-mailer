import { Resolver } from "node:dns/promises";
import { analyzeHostname } from "../domain-scope.js";
export type DnsStatus = "NOERROR" | "NODATA" | "NXDOMAIN" | "SERVFAIL" | "REFUSED" | "TIMEOUT" | "NETWORK_ERROR";
export interface DnsResolutionResult {
    status: DnsStatus;
    addresses: string[];
    families?: DnsStatus[];
}
export interface DomainNetworkContext extends ReturnType<typeof analyzeHostname> {
    publicDns: DnsResolutionResult;
    privateDns: DnsResolutionResult;
    detectedContext: "public" | "private" | "hybrid" | "unresolved" | "unknown";
}
export declare const isGlobalAddress: (ip: string) => boolean;
export declare const negative: (status: DnsStatus) => status is "NODATA" | "NXDOMAIN";
export declare const temporary: (status: DnsStatus) => status is "NETWORK_ERROR" | "REFUSED" | "SERVFAIL" | "TIMEOUT";
export declare const dnsStatus: (err: unknown) => DnsStatus;
export declare function parseResolverServers(value: string | undefined): string[] | null;
/** Libc resolver fallback used only when no explicit private resolver is configured. */
export declare function lookupSystemAddresses(name: string): Promise<string[]>;
export declare function resolver(servers?: string): Resolver;
export declare function publicResolver(): Resolver;
export type ResolverSettingName = "public" | "private" | "upstream" | "acme" | "http01" | "dns01Hosts";
export type ResolverDiagnosticStatus = "ok" | "valid" | "unconfigured" | "invalid" | "unreachable" | "refused";
export interface ResolverDiagnostic {
    name: ResolverSettingName;
    configured: boolean;
    status: ResolverDiagnosticStatus;
    detail?: string;
}
/** Pure configuration check, usable at startup and in tests without network. */
export declare function classifyResolverSetting(name: ResolverSettingName, value: string | undefined): {
    configured: boolean;
    status: "valid";
    detail: string;
} | {
    configured: boolean;
    status: "valid";
    detail?: undefined;
} | {
    configured: boolean;
    status: "invalid";
    detail: string;
} | {
    configured: false;
    status: "unconfigured";
    detail: string | undefined;
};
/**
 * Startup/runtime diagnostics for the adaptive DNS controls. This never
 * depends on a commercial DNS provider: it only checks the resolvers that were
 * actually configured and reports reachability from this process.
 */
export declare function diagnoseDnsResolvers(): Promise<ResolverDiagnostic[]>;
export declare function combineFamilies(parts: DnsResolutionResult[]): DnsResolutionResult;
export declare function resolveAddresses(r: Pick<Resolver, "resolve4" | "resolve6">, name: string): Promise<DnsResolutionResult>;
export declare function classifyViews(pub: DnsResolutionResult, local: DnsResolutionResult): DomainNetworkContext["detectedContext"];
export declare function networkContext(host: string, serverId?: string | null): Promise<DomainNetworkContext>;
/**
 * Per-host diagnostics for the two views. A resolver answering example.com
 * proves reachability, not that it can resolve the actual private hostname or
 * that the domain is not filtered (NXDOMAIN vs deliberately refused).
 */
export declare function diagnoseDomainResolution(host: string, serverId?: string | null): Promise<{
    hostname: string;
    detectedContext: "hybrid" | "private" | "public" | "unknown" | "unresolved";
    publicCertificateEligible: boolean;
    public: {
        status: DnsStatus;
        addresses: string[];
        resolverReachable: boolean;
        refused: boolean;
        filtered: boolean;
    };
    private: {
        status: DnsStatus;
        addresses: string[];
        resolverReachable: boolean;
        refused: boolean;
        filtered: boolean;
    };
    caa: string[];
}>;
export declare function discoverChallenge(r: Pick<Resolver, "resolveCname" | "resolveSoa" | "resolveNs">, host: string): Promise<{
    name: string;
    zone: string;
    ns: string[];
}>;
