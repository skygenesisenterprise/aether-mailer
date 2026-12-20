import { getDomainRequirements } from "../domain-scope.js";
import { isGlobalAddress, temporary } from "../dns/resolution.js";
export function routerTls(route) {
    if (route.certificateType === "custom" && route.customCertResolver &&
        route.tlsPlan?.strategy !== "existing-certificate")
        return { certResolver: route.customCertResolver };
    if (route.certificateType === "letsencrypt" && getDomainRequirements(route.host ?? "").allowsPublicAcme &&
        !route.host?.startsWith("*.") &&
        (!route.tlsPlan || route.tlsPlan.strategy === "traefik-http-01") &&
        route.tlsPlan?.renewalOwner !== "native-acme") {
        return { certResolver: "letsencrypt" };
    }
    return {};
}
export function selectChallenge(context, http, hasPublicView) {
    if (!context.publicCertificateEligible)
        throw new Error("PUBLIC_CERTIFICATE_INELIGIBLE");
    if (context.hostname.startsWith("*.") || http === "unavailable")
        return "native-dns-01";
    if (hasPublicView && (temporary(context.publicDns.status) || context.publicDns.families?.some(temporary))) {
        throw new Error("DNS_LOOKUP_FAILED");
    }
    const addresses = hasPublicView ? context.publicDns.addresses : context.privateDns.addresses;
    if ((hasPublicView && !addresses.length) || addresses.some(ip => !isGlobalAddress(ip)) ||
        (context.detectedContext === "hybrid" && http !== "compatible"))
        return "native-dns-01";
    return "traefik-http-01";
}
export function hostRule(host) {
    if (!host.startsWith("*."))
        return `Host(\`${host}\`)`;
    const suffix = host.slice(2).replaceAll(".", "\\.");
    return `HostRegexp(\`^[^.]+\\.${suffix}$\`)`;
}
