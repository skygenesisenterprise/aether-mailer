import os from "node:os";
import { isIP } from "node:net";
import { db, server as serverTable } from "../db/index.js";
import { eq } from "drizzle-orm";
import { networkContext } from "../utils/dns/resolution.js";
import { getWebServerSettings } from "./web-server-settings.js";
const parseAddressList = (value) => (value ?? "")
    .split(",")
    .map((item) => item.trim().replace(/^\[|\]$/g, ""))
    .filter((item) => isIP(item) !== 0);
/**
 * Authorized ingress addresses are derived from Aether Mailer's own managed server
 * configuration and administrator-provided bindings. Never from a DNS result
 * alone: a private DNS answer is not an access authorization.
 */
export const authorizedIngressAddresses = async (params) => {
    const addresses = new Set(parseAddressList(process.env.AETHER_MAILER_INGRESS_ADDRESSES));
    if (params.serverId) {
        const row = await db.query.server.findFirst({
            where: eq(serverTable.serverId, params.serverId),
            columns: { ipAddress: true, organizationId: true },
        });
        if (!row || row.organizationId !== params.organizationId) {
            throw new Error("CERTIFICATE_OWNERSHIP_CONFLICT");
        }
        if (row.ipAddress && isIP(row.ipAddress))
            addresses.add(row.ipAddress);
    }
    else {
        const settings = await getWebServerSettings();
        if (settings?.serverIp && isIP(settings.serverIp))
            addresses.add(settings.serverIp);
        const configured = parseAddressList(process.env.AETHER_MAILER_LOCAL_INGRESS_ADDRESSES);
        for (const address of configured)
            addresses.add(address);
        // Automatic interface discovery is only a fallback. When the
        // administrator configured explicit local ingress addresses, every
        // other interface is intentionally out of scope.
        if (configured.length === 0) {
            for (const entries of Object.values(os.networkInterfaces())) {
                for (const entry of entries ?? []) {
                    if (!entry.internal && isIP(entry.address))
                        addresses.add(entry.address);
                }
            }
        }
    }
    return [...addresses].filter((address) => isIP(address) !== 0);
};
export const trustPolicyForTarget = (customCaPem) => {
    if (process.env.AETHER_MAILER_ACME_STAGING === "true")
        return "acme-staging";
    if (customCaPem?.includes("BEGIN CERTIFICATE") || process.env.AETHER_MAILER_CUSTOM_CA_PEM?.includes("BEGIN CERTIFICATE")) {
        return "custom-ca";
    }
    return "public-ca";
};
export async function buildTlsVerificationContext(params) {
    const hostname = params.hostname.trim().toLowerCase().replace(/\.$/, "");
    const addresses = await authorizedIngressAddresses({
        organizationId: params.organizationId,
        serverId: params.serverId ?? null,
    });
    let network = "public";
    try {
        const view = await networkContext(hostname, params.serverId ?? undefined);
        if (view.detectedContext === "public" || view.detectedContext === "private" || view.detectedContext === "hybrid") {
            network = view.detectedContext;
        }
        else if (view.privateDns.addresses.length > 0) {
            network = "private";
        }
        else if (view.publicDns.addresses.some((ip) => isIP(ip))) {
            network = "public";
        }
    }
    catch {
        // Unresolvable views still need an explicit context. A managed server on
        // a private address is private unless the public view proves otherwise.
        network = params.serverId ? "private" : "public";
    }
    const customCaPem = params.customCaPem ?? process.env.AETHER_MAILER_CUSTOM_CA_PEM;
    return {
        hostname,
        organizationId: params.organizationId,
        serverId: params.serverId ?? null,
        networkContext: network,
        trustPolicy: params.trustPolicy ?? trustPolicyForTarget(customCaPem),
        authorizedIngressAddresses: addresses,
        customCaPem,
    };
}
