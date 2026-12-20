import { Resolver, lookup } from "node:dns/promises";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { analyzeHostname } from "../domain-scope";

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

export const isGlobalAddress = (ip: string) => !!isIP(ip) && ipaddr.process(ip).range() === "unicast";
export const negative = (status: DnsStatus) => status === "NXDOMAIN" || status === "NODATA";
export const temporary = (status: DnsStatus) => !negative(status) && status !== "NOERROR";
export const dnsStatus = (err: unknown): DnsStatus => {
	const codes: Record<string, DnsStatus> = {
		ENODATA: "NODATA", ENOTFOUND: "NXDOMAIN", ESERVFAIL: "SERVFAIL",
		EREFUSED: "REFUSED", ETIMEOUT: "TIMEOUT", ETIMEDOUT: "TIMEOUT",
	};
	return codes[(err as NodeJS.ErrnoException)?.code ?? ""] ?? "NETWORK_ERROR";
};

/**
 * Operator-supplied resolvers are configuration, not user input, but a typo
 * must fail closed rather than fall back to a resolver in another network.
 * Only IP literals are accepted (the docs promise IPs, and hostnames would
 * require resolving through the very resolver being configured).
 */
const validPort = (port: string | undefined) => {
	if (port === undefined) return true;
	const value = Number(port);
	return /^\d+$/.test(port) && Number.isInteger(value) && value >= 1 && value <= 65535;
};

/**
 * Accepts only IP literals, optionally with a port. IPv6 with a port must stay
 * bracketed for Node's Resolver.setServers() (`[::1]:8054`), while a bare IPv6
 * literal stays unbracketed. Invalid syntax returns null so the caller fails
 * closed instead of falling back to another network resolver.
 */
const parseResolverServer = (value: string): string | null => {
	if (isIP(value)) return value;
	const v6 = value.match(/^\[([^\]]+)\](?::(\d+))?$/);
	if (v6) {
		if (!isIP(v6[1]!) || !validPort(v6[2])) return null;
		return v6[2] ? `[${v6[1]!}]:${v6[2]}` : v6[1]!;
	}
	const v4 = value.match(/^([^:]+)(?::(\d+))?$/);
	if (v4 && isIP(v4[1]!) && !v4[1]!.includes(":")) {
		if (!validPort(v4[2])) return null;
		return v4[2] ? `${v4[1]!}:${v4[2]}` : v4[1]!;
	}
	return null;
};

export function parseResolverServers(value: string | undefined): string[] | null {
	if (!value?.trim()) return null;
	const parts = value.split(",").map(s => s.trim());
	if (!parts.length || parts.some(part => !part)) return null;
	const servers = parts.map(parseResolverServer);
	if (servers.some(s => s === null)) return null;
	return servers as string[];
}

/** Libc resolver fallback used only when no explicit private resolver is configured. */
export async function lookupSystemAddresses(name: string): Promise<string[]> {
	try {
		const rows = await lookup(name, { all: true, verbatim: true });
		return [...new Set(rows.map(row => row.address).filter(ip => isIP(ip)))];
	} catch {
		return [];
	}
}

// c-ares handles truncation by retrying over TCP. Never mutate the process resolver.
export function resolver(servers?: string) {
	const instance = new Resolver({ timeout: 1500, tries: 2 });
	const parsed = parseResolverServers(servers);
	if (parsed) instance.setServers(parsed);
	return instance;
}
export function publicResolver() {
	if (!process.env.AETHER_MAILER_PUBLIC_DNS?.trim()) throw new Error("PUBLIC_DNS_RESOLVER_REQUIRED");
	if (!parseResolverServers(process.env.AETHER_MAILER_PUBLIC_DNS)) throw new Error("PUBLIC_DNS_RESOLVER_INVALID");
	return resolver(process.env.AETHER_MAILER_PUBLIC_DNS);
}

export type ResolverSettingName = "public" | "private" | "upstream" | "acme" | "http01" | "dns01Hosts";
export type ResolverDiagnosticStatus = "ok" | "valid" | "unconfigured" | "invalid" | "unreachable" | "refused";
export interface ResolverDiagnostic {
	name: ResolverSettingName;
	configured: boolean;
	status: ResolverDiagnosticStatus;
	detail?: string;
}

/** Pure configuration check, usable at startup and in tests without network. */
export function classifyResolverSetting(name: ResolverSettingName, value: string | undefined) {
	const configured = !!value?.trim();
	if (name === "acme") {
		if (!configured) return { configured, status: "valid" as const, detail: "Let's Encrypt production" };
		return value === "true" || value === "false"
			? { configured: true, status: "valid" as const, detail: value === "true" ? "Let's Encrypt staging" : "Let's Encrypt production" }
			: { configured, status: "invalid" as const, detail: "expected true or false" };
	}
	if (name === "http01") {
		return !configured || ["verified", "disabled"].includes(value!)
			? { configured, status: "valid" as const }
			: { configured, status: "invalid" as const, detail: "expected verified, disabled or empty" };
	}
	if (name === "dns01Hosts") {
		const patterns = value?.split(",").map(h => h.trim()).filter(Boolean) ?? [];
		const invalid = patterns.find(p => !p.split(".").every(label => /^(\*|[a-z0-9_-]{1,63})$/i.test(label)));
		return invalid
			? { configured, status: "invalid" as const, detail: `invalid host pattern: ${invalid}` }
			: { configured, status: "valid" as const };
	}
	if (!configured) {
		return { configured, status: "unconfigured" as const, detail: name === "private" ? "uses the container resolver" : undefined };
	}
	const servers = parseResolverServers(value);
	if (!servers) return { configured, status: "invalid" as const, detail: "expected comma-separated IP addresses" };
	if (name === "upstream" && (servers.length > 4 || servers.some(s => ["127.0.0.1", "127.0.0.1:53", "::1", "[::1]", "[::1]:53"].includes(s))))
		return { configured, status: "invalid" as const, detail: "expected at most four non-loopback IPs" };
	return { configured, status: "valid" as const };
}

/**
 * Startup/runtime diagnostics for the adaptive DNS controls. This never
 * depends on a commercial DNS provider: it only checks the resolvers that were
 * actually configured and reports reachability from this process.
 */
export async function diagnoseDnsResolvers(): Promise<ResolverDiagnostic[]> {
	const results: ResolverDiagnostic[] = [];
	const values: Record<ResolverSettingName, string | undefined> = {
		public: process.env.AETHER_MAILER_PUBLIC_DNS,
		private: process.env.AETHER_MAILER_PRIVATE_DNS,
		upstream: process.env.AETHER_MAILER_DNS_UPSTREAM,
		acme: process.env.AETHER_MAILER_ACME_STAGING,
		http01: process.env.AETHER_MAILER_HTTP01,
		dns01Hosts: process.env.AETHER_MAILER_DNS01_HOSTS,
	};
	for (const name of ["public", "private", "upstream"] as const) {
		const setting = classifyResolverSetting(name, values[name]);
		if (setting.status !== "valid") {
			results.push({ name, ...setting });
			continue;
		}
		try {
			const found = await resolveAddresses(resolver(values[name]), "example.com");
			const status: ResolverDiagnosticStatus =
				found.status === "NOERROR" ? "ok"
					: found.status === "REFUSED" ? "refused"
						: found.status === "NXDOMAIN" || found.status === "NODATA" ? "ok"
							: "unreachable";
			results.push({
				name,
				configured: true,
				status,
				detail:
					status === "ok" ? `resolver answered (${found.status})`
						: status === "refused" ? "resolver refused the query"
							: `resolver status: ${found.status}`,
			});
		} catch {
			results.push({ name, configured: true, status: "unreachable", detail: "resolver did not answer" });
		}
	}
	for (const name of ["acme", "http01", "dns01Hosts"] as const) {
		results.push({ name, ...classifyResolverSetting(name, values[name]) });
	}
	return results;
}

export function combineFamilies(parts: DnsResolutionResult[]): DnsResolutionResult {
	const addresses = [...new Set(parts.flatMap(p => p.addresses).filter(ip => isIP(ip)))];
	const families = parts.map(p => p.status);
	return { addresses, families, status: addresses.length ? "NOERROR" :
		families.find(temporary) ?? (families.includes("NXDOMAIN") ? "NXDOMAIN" : "NODATA") };
}

export async function resolveAddresses(r: Pick<Resolver,"resolve4"|"resolve6">, name: string) {
	return combineFamilies(await Promise.all(["resolve4","resolve6"].map(async method => {
		try {
			const addresses = await (method === "resolve4" ? r.resolve4(name) : r.resolve6(name));
			return { addresses, status: addresses.length ? "NOERROR" as const : "NODATA" as const };
		} catch (e) { return { addresses: [], status: dnsStatus(e) }; }
	})));
}

// Run in the target's resolver namespace. Never substitute the panel's view on SSH failure.
async function remoteView(serverId: string, name: string) {
	const { execAsyncRemote } = await import("../process/execAsync");
	return combineFamilies(await Promise.all(["A","AAAA"].map(async type => {
		try {
			const { stdout } = await Promise.race([
				execAsyncRemote(serverId, `dig +time=2 +tries=2 +noall +comments +answer ${name}. ${type} || true`),
				new Promise<never>((_,reject) => setTimeout(() => reject({code:"ETIMEOUT"}),6500)),
			]);
			const addresses = stdout.split("\n").map(line => line.trim().split(/\s+/).pop() ?? "").filter(ip => isIP(ip));
			const code = stdout.match(/status: (\w+)/)?.[1];
			const status: DnsStatus = code === "NOERROR" ? (addresses.length ? "NOERROR" : "NODATA")
				: code === "NXDOMAIN" || code === "SERVFAIL" || code === "REFUSED" ? code
				: /timed out/.test(stdout) ? "TIMEOUT" : "NETWORK_ERROR";
			return { status, addresses };
		} catch (e) { return { status: dnsStatus(e), addresses: [] }; }
	})));
}

export function classifyViews(pub: DnsResolutionResult, local: DnsResolutionResult): DomainNetworkContext["detectedContext"] {
	if (temporary(pub.status) || temporary(local.status)) return "unknown";
	if (pub.addresses.some(isGlobalAddress)) {
		return [...pub.addresses,...local.addresses].some(ip => !isGlobalAddress(ip)) ||
			local.addresses.some(ip => !pub.addresses.includes(ip)) ? "hybrid" : "public";
	}
	return pub.addresses.length || local.addresses.length ? "private" : "unresolved";
}

export async function networkContext(host: string, serverId?: string|null): Promise<DomainNetworkContext> {
	const info = analyzeHostname(host);
	if (!info.valid) throw new Error("INVALID_HOSTNAME");
	if (!serverId && process.env.AETHER_MAILER_PRIVATE_DNS?.trim() && !parseResolverServers(process.env.AETHER_MAILER_PRIVATE_DNS))
		throw new Error("PRIVATE_DNS_RESOLVER_INVALID");
	const name = info.hostname.replace(/^\*\./,"");
	const localPrivateView = async () => {
		if (process.env.AETHER_MAILER_PRIVATE_DNS?.trim()) {
			return resolveAddresses(resolver(process.env.AETHER_MAILER_PRIVATE_DNS),name);
		}
		// No explicit private resolver: the container resolver is libc
		// getaddrinfo (honours /etc/hosts and /etc/resolv.conf).
		const lookedUp = await lookupSystemAddresses(name);
		if (lookedUp.length) return { status:"NOERROR" as const, addresses:lookedUp };
		return resolveAddresses(resolver(),name);
	};
	const [publicDns,privateDns] = await Promise.all([
		info.publicCertificateEligible && process.env.AETHER_MAILER_PUBLIC_DNS?.trim()
			? resolveAddresses(publicResolver(),name) : { status:"NETWORK_ERROR" as const, addresses:[] },
		serverId ? remoteView(serverId,name) : localPrivateView(),
	]);
	return { ...info, publicDns, privateDns, detectedContext: classifyViews(publicDns,privateDns) };
}

/**
 * Per-host diagnostics for the two views. A resolver answering example.com
 * proves reachability, not that it can resolve the actual private hostname or
 * that the domain is not filtered (NXDOMAIN vs deliberately refused).
 */
export async function diagnoseDomainResolution(host: string, serverId?: string | null) {
	const context = await networkContext(host, serverId);
	const view = (result: DnsResolutionResult) => ({
		status: result.status,
		addresses: result.addresses,
		resolverReachable: result.status === "NOERROR" || result.status === "NXDOMAIN" || result.status === "NODATA" || result.status === "REFUSED",
		refused: result.status === "REFUSED",
		filtered: result.status === "NODATA" && result.addresses.length === 0,
	});
	let caa: string[] = [];
	try {
		const publicDns = process.env.AETHER_MAILER_PUBLIC_DNS?.trim();
		const r = publicDns ? publicResolver() : resolver();
		const records = await r.resolveCaa(context.hostname.replace(/^\*\./, ""));
		caa = records.map((record) => [record.issue, record.issuewild, record.iodef].filter(Boolean).join(" ") || "caa");
	} catch {
		caa = [];
	}
	return {
		hostname: context.hostname,
		detectedContext: context.detectedContext,
		publicCertificateEligible: context.publicCertificateEligible,
		public: view(context.publicDns),
		private: view(context.privateDns),
		caa,
	};
}

export async function discoverChallenge(r: Pick<Resolver,"resolveCname"|"resolveSoa"|"resolveNs">, host: string) {
	let name = `_acme-challenge.${host.replace(/^\*\./,"")}`;
	const seen = new Set<string>();
	for (;;) {
		if (seen.has(name) || seen.size >= 8 || name.length > 253 ||
			!name.split(".").every(label => /^[a-z0-9_-]{1,63}$/.test(label))) throw new Error("DNS_DELEGATION_INVALID");
		seen.add(name);
		const aliases = await r.resolveCname(name).catch(e => {
			if (!negative(dnsStatus(e))) throw new Error("DNS_LOOKUP_FAILED");
			return [];
		});
		if (!aliases[0]) break;
		name = aliases[0].toLowerCase().replace(/\.$/,"");
	}
	const labels = name.split(".");
	for (let depth=0; labels.length > 1 && depth<16; depth++,labels.shift()) {
		const zone = labels.join(".");
		try {
			await r.resolveSoa(zone);
			const ns = await r.resolveNs(zone);
			if (ns.length) return { name, zone, ns };
		} catch(e) { if (!negative(dnsStatus(e))) throw new Error("DNS_LOOKUP_FAILED"); }
	}
	throw new Error("DNS_ZONE_NOT_FOUND");
}
