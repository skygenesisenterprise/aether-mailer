import { hostnameMatchesCertificate } from "../utils/tls/certificate";
import { probeTlsEndpoint, type TlsProbeResult, type TlsVerificationContext } from "../utils/tls/runtime-probe";
import { getTraefikRuntimeOverview } from "./traefik-runtime";
import { buildTlsVerificationContext } from "./tls-verification";

export type IngressHealthCode =
	| "DNS_RESOLUTION_FAILED"
	| "NO_AUTHORIZED_INGRESS_ENDPOINT"
	| "TCP_CONNECTION_FAILED"
	| "TLS_HANDSHAKE_FAILED"
	| "CERTIFICATE_NOT_TRUSTED"
	| "CERTIFICATE_HOSTNAME_MISMATCH"
	| "CERTIFICATE_FINGERPRINT_MISMATCH"
	| "TRAEFIK_DEFAULT_CERT"
	| "CERTIFICATE_NOT_SERVED"
	| "ROUTER_NOT_FOUND"
	| "ROUTER_DISABLED"
	| "SERVICE_NOT_FOUND"
	| "BACKEND_UNREACHABLE"
	| "BACKEND_PORT_MISMATCH"
	| "CONFIGURATION_NOT_APPLIED"
	| "RUNTIME_VERIFICATION_UNAVAILABLE";

export interface IngressHealthResult {
	hostname: string;
	authorizedEndpoint: string | null;
	networkContext: TlsVerificationContext["networkContext"] | null;
	tls: TlsProbeResult | null;
	routerStatus: "enabled" | "disabled" | "missing" | "unknown";
	serviceStatus: "available" | "degraded" | "missing" | "unreachable" | "unknown";
	backendReachable: boolean | null;
	codes: IngressHealthCode[];
	checkedAt: string;
}

const mapProbeIssues = (issues: string[]): IngressHealthCode[] => {
	const codes: IngressHealthCode[] = [];
	for (const issue of issues) {
		if (issue === "NO_ELIGIBLE_ADDRESS" || issue === "NO_AUTHORIZED_INGRESS_ENDPOINT") codes.push("NO_AUTHORIZED_INGRESS_ENDPOINT");
		else if (/RESOLVER_INVALID|DNS_LOOKUP_FAILED|NXDOMAIN|NODATA|SERVFAIL|REFUSED|TIMEOUT|NETWORK_ERROR/.test(issue)) codes.push("DNS_RESOLUTION_FAILED");
		else if (/ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH|TLS_TIMEOUT|TLS_CLOSED/.test(issue)) codes.push("TCP_CONNECTION_FAILED");
		else if (issue === "NO_PEER_CERTIFICATE" || issue === "TLS_HANDSHAKE_FAILED") codes.push("TLS_HANDSHAKE_FAILED");
		else if (issue === "CERTIFICATE_NOT_TRUSTED") codes.push("CERTIFICATE_NOT_TRUSTED");
		else if (issue === "CERTIFICATE_HOSTNAME_MISMATCH") codes.push("CERTIFICATE_HOSTNAME_MISMATCH");
		else if (issue === "CERTIFICATE_FINGERPRINT_MISMATCH") codes.push("CERTIFICATE_FINGERPRINT_MISMATCH");
		else if (issue === "TRAEFIK_DEFAULT_CERT" || issue === "DEFAULT_CERTIFICATE_SERVED") codes.push("TRAEFIK_DEFAULT_CERT");
		else if (issue === "CERTIFICATE_OUTSIDE_VALIDITY_WINDOW" || issue === "STAGING_CERTIFICATE_NOT_VALID") codes.push("CERTIFICATE_NOT_SERVED");
	}
	return [...new Set(codes)];
};

/**
 * Bounded backend/ingress health verification. TLS availability is kept
 * separate from HTTP application health: a valid handshake does not prove the
 * backend is healthy and an HTTP error does not make the certificate invalid.
 */
export async function diagnoseIngressHealth(params: {
	hostname: string;
	organizationId: string;
	serverId?: string | null;
	port?: number;
	expectedCertificatePem?: string;
	expectedFingerprint?: string;
	path?: string | null;
	verificationContext?: TlsVerificationContext;
}): Promise<IngressHealthResult> {
	const checkedAt = new Date().toISOString();
	const hostname = params.hostname.trim().toLowerCase().replace(/\.$/, "");
	const codes: IngressHealthCode[] = [];
	let context = params.verificationContext;
	if (!context && params.organizationId) {
		context = await buildTlsVerificationContext({
			hostname,
			organizationId: params.organizationId,
			serverId: params.serverId ?? null,
		});
	}
	const overview = await getTraefikRuntimeOverview(params.serverId).catch(() => null);
	const hostMatchesRule = (rule: string, host: string) => {
		const lower = rule.toLowerCase();
		if (lower.includes(`host(\`${host}\`)`) || lower.includes(`host(\"${host}\")`)) return true;
		for (const match of lower.matchAll(/hostregexp\(\s*[`"']([^`"']+)[`"']\s*\)/g)) {
			try {
				if (new RegExp(match[1]!, "i").test(host)) return true;
			} catch {
				// Ignore malformed administrator regex rules.
			}
		}
		return false;
	};
	const matchingRouters = overview?.routers.filter((router) => {
		const rule = router.rule || "";
		const hostOk = hostMatchesRule(rule, hostname);
		const pathOk = !params.path || params.path === "/" || rule.toLowerCase().includes(`pathprefix(\`${params.path.toLowerCase()}\`)`);
		return hostOk && pathOk;
	}) ?? [];
	const router = matchingRouters.find((r) => r.status === "enabled") ?? matchingRouters[0] ?? null;
	let routerStatus: IngressHealthResult["routerStatus"] = "unknown";
	let serviceStatus: IngressHealthResult["serviceStatus"] = "unknown";
	let backendReachable: boolean | null = null;
	if (overview && overview.runtimeAvailable) {
		if (!router) {
			routerStatus = "missing";
			codes.push("ROUTER_NOT_FOUND");
		} else if (router.status === "disabled" || router.error) {
			routerStatus = "disabled";
			codes.push("ROUTER_DISABLED");
		} else {
			routerStatus = "enabled";
		}
		const qualifiedService = router?.service ?? null;
		const serviceName = qualifiedService?.replace(/@[a-z0-9_-]+$/i, "") ?? null;
		if (serviceName) {
			const providerSuffix = qualifiedService?.includes("@")
				? qualifiedService.slice(qualifiedService.lastIndexOf("@"))
				: null;
			const service = overview.services.find((candidate) => {
				const name = candidate.name.replace(/@[a-z0-9_-]+$/i, "");
				if (name !== serviceName) return false;
				if (!providerSuffix) return true;
				return candidate.name.endsWith(providerSuffix);
			});
			if (!service) {
				serviceStatus = "missing";
				codes.push("SERVICE_NOT_FOUND");
			} else {
				const states = Object.values(service.serverStatus ?? {});
				const downCount = states.filter((state) => /down|unhealthy|error/i.test(String(state))).length;
				const down = downCount > 0;
				backendReachable = states.length > 0 ? !down : null;
				if (states.length === 0) serviceStatus = "unknown";
				else if (downCount === states.length) serviceStatus = "unreachable";
				else if (down) serviceStatus = "degraded";
				else serviceStatus = "available";
				if (down) codes.push("BACKEND_UNREACHABLE");
			}
		}
	} else if (overview) {
		codes.push("RUNTIME_VERIFICATION_UNAVAILABLE");
	}

	let tls: TlsProbeResult | null = null;
	if (context) {
		tls = await probeTlsEndpoint({
			hostname,
			port: params.port ?? 443,
			serverId: params.serverId ?? null,
			verificationContext: context,
			expectedCertificatePem: params.expectedCertificatePem,
			expectedFingerprint: params.expectedFingerprint,
		});
		codes.push(...mapProbeIssues(tls.issues));
		if (tls.ok && tls.address && !router) {
			// A certificate may be served by another authorized endpoint while the
			// router is not found in this view.
			codes.push("CERTIFICATE_NOT_SERVED");
		}
	}
	if (tls && !tls.ok && !codes.some((code) => code.startsWith("CERTIFICATE_") || code === "TRAEFIK_DEFAULT_CERT")) {
		codes.push("CERTIFICATE_NOT_SERVED");
	}
	// Attach the persisted certificate mismatch when the caller supplies one.
	if (params.expectedFingerprint && tls?.certificate) {
		const covered = tls.certificate.sans.length
			? tls.certificate.sans.some((san) => hostnameMatchesCertificate(hostname, san))
			: hostnameMatchesCertificate(hostname, hostname);
		if (!covered) codes.push("CERTIFICATE_HOSTNAME_MISMATCH");
	}
	return {
		hostname,
		authorizedEndpoint: tls?.address ?? null,
		networkContext: tls?.networkContext ?? context?.networkContext ?? null,
		tls,
		routerStatus,
		serviceStatus,
		backendReachable,
		codes: [...new Set(codes)],
		checkedAt,
	};
}
