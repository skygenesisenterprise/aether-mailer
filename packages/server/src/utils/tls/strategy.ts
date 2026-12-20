import { getDomainRequirements } from "../domain-scope";
import { isGlobalAddress, temporary, type DomainNetworkContext } from "../dns/resolution";

export type TlsRenewalOwner = "native-acme" | "traefik-acme" | "custom" | "manual";

export interface TlsPlan {
	strategy: "native-dns-01" | "existing-certificate" | "traefik-http-01";
	organizationId: string;
	serverId: string|null;
	hostname: string;
	/** Exactly one mechanism owns renewal for this certificate. */
	renewalOwner?: TlsRenewalOwner;
	certificateId?: string | null;
	certificatePath?: string | null;
	/** Routes whose labels/config changed and need an explicit redeploy. */
	redeployRequired?: boolean;
}

export interface RouteTls {
	host?: string|null;
	https?: boolean;
	certificateType?: string|null;
	customCertResolver?: string|null;
	tlsPlan?: TlsPlan|null;
}

export function routerTls(route: RouteTls): {certResolver?: string} {
	if (route.certificateType === "custom" && route.customCertResolver &&
		route.tlsPlan?.strategy !== "existing-certificate") return {certResolver: route.customCertResolver};
	if (route.certificateType === "letsencrypt" && getDomainRequirements(route.host ?? "").allowsPublicAcme &&
		!route.host?.startsWith("*.") &&
		(!route.tlsPlan || route.tlsPlan.strategy === "traefik-http-01") &&
		route.tlsPlan?.renewalOwner !== "native-acme") {
		return {certResolver:"letsencrypt"};
	}
	return {};
}

export function selectChallenge(
	context: DomainNetworkContext,
	http: "compatible" | "unavailable" | "unknown",
	hasPublicView: boolean,
): "native-dns-01" | "traefik-http-01" {
	if (!context.publicCertificateEligible) throw new Error("PUBLIC_CERTIFICATE_INELIGIBLE");
	if (context.hostname.startsWith("*.") || http === "unavailable") return "native-dns-01";
	if (hasPublicView && (temporary(context.publicDns.status) || context.publicDns.families?.some(temporary))) {
		throw new Error("DNS_LOOKUP_FAILED");
	}
	const addresses = hasPublicView ? context.publicDns.addresses : context.privateDns.addresses;
	if ((hasPublicView && !addresses.length) || addresses.some(ip => !isGlobalAddress(ip)) ||
		(context.detectedContext === "hybrid" && http !== "compatible")) return "native-dns-01";
	return "traefik-http-01";
}

export function hostRule(host:string){
 if(!host.startsWith("*.")) return `Host(\`${host}\`)`;
 const suffix=host.slice(2).replaceAll(".","\\.");
 return `HostRegexp(\`^[^.]+\\.${suffix}$\`)`;
}
