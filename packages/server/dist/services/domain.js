import { isIP } from "node:net";
import os from "node:os";
import { db } from "../db/index.js";
import { getWebServerSettings } from "../services/web-server-settings.js";
import { generateRandomDomain } from "../templates/index.js";
import { execAsyncRemote } from "../utils/process/execAsync.js";
import { manageDomain } from "../utils/traefik/domain.js";
import { getPublicIpWithFallback } from "../wss/utils.js";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { domains } from "../db/schema/index.js";
import { networkContext, } from "../utils/dns/resolution.js";
import { getDomainRequirements } from "../utils/domain-scope.js";
import { findApplicationById } from "./application.js";
import { detectCDNProvider } from "./cdn.js";
import { findServerById } from "./server.js";
import { domainTarget, planDomain } from "./tls-plan.js";
export const createDomain = async (input) => {
    const tlsPlan = await planDomain(input);
    const result = await db.transaction(async (tx) => {
        const domain = await tx
            .insert(domains)
            .values({
            ...input,
            tlsPlan,
            host: input.host?.trim(),
        })
            .returning()
            .then((response) => response[0]);
        if (!domain) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating domain",
            });
        }
        if (domain.applicationId) {
            const application = await findApplicationById(domain.applicationId);
            await manageDomain(application, domain);
        }
        return domain;
    });
    return result;
};
export const generateTraefikMeDomain = async (appName, _userId, serverId) => {
    if (serverId) {
        const server = await findServerById(serverId);
        return generateRandomDomain({
            serverIp: server.ipAddress,
            projectName: appName,
        });
    }
    if (process.env.NODE_ENV === "development") {
        return generateRandomDomain({
            serverIp: "",
            projectName: appName,
        });
    }
    const settings = await getWebServerSettings();
    return generateRandomDomain({
        serverIp: settings?.serverIp || "",
        projectName: appName,
    });
};
export const generateWildcardDomain = (appName, serverDomain) => {
    return `${appName}-${serverDomain}`;
};
export const findDomainById = async (domainId) => {
    const domain = await db.query.domains.findFirst({
        where: eq(domains.domainId, domainId),
        with: {
            application: {
                columns: { applicationId: true, appName: true, name: true },
            },
        },
    });
    if (!domain) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Domain not found",
        });
    }
    return domain;
};
export const findDomainsByApplicationId = async (applicationId) => {
    const domainsArray = await db.query.domains.findMany({
        // Cloud-managed hostnames are surfaced separately with their provisioning
        // status; keeping them out of the custom-domain list prevents users from
        // editing the host and breaking the stable generated URL.
        where: and(eq(domains.applicationId, applicationId), eq(domains.cloudManaged, false)),
        with: {
            application: {
                columns: { applicationId: true, appName: true, name: true },
            },
        },
    });
    return domainsArray;
};
export const findDomainsByComposeId = async (composeId) => {
    const domainsArray = await db.query.domains.findMany({
        where: eq(domains.composeId, composeId),
        with: {
            compose: {
                columns: { composeId: true, appName: true, name: true },
            },
        },
    });
    return domainsArray;
};
const normalizeHost = (host) => host?.trim().toLowerCase().replace(/\.$/, "") || "";
const hasOwn = (obj, key) => Object.hasOwn(obj, key);
export const tlsRelevantChanged = (current, next) => {
    const candidateHost = hasOwn(next, "host")
        ? normalizeHost(next.host)
        : normalizeHost(current.host);
    const currentHost = normalizeHost(current.host);
    if (candidateHost !== currentHost)
        return true;
    if (hasOwn(next, "https") &&
        (next.https ?? false) !== (current.https ?? false))
        return true;
    if (hasOwn(next, "certificateType") &&
        (next.certificateType ?? "none") !== (current.certificateType ?? "none"))
        return true;
    if (hasOwn(next, "customCertResolver") &&
        (next.customCertResolver ?? null) !== (current.customCertResolver ?? null))
        return true;
    if (hasOwn(next, "customEntrypoint") &&
        (next.customEntrypoint ?? null) !== (current.customEntrypoint ?? null))
        return true;
    // Target ownership changes can invalidate a persisted TLS plan.
    for (const key of [
        "applicationId",
        "composeId",
        "previewDeploymentId",
    ]) {
        if (hasOwn(next, key) && (next[key] ?? null) !== (current[key] ?? null))
            return true;
    }
    // Legacy enabled domains may lack a persisted plan; only plan when HTTPS/cert requires it.
    if (next.enabled === true &&
        !current.tlsPlan &&
        (next.https ?? current.https))
        return true;
    // If HTTPS is enabled but no plan exists (stale/missing), replan.
    if ((next.https ?? current.https) &&
        (next.certificateType ?? current.certificateType) === "letsencrypt" &&
        !current.tlsPlan)
        return true;
    return false;
};
export const updateDomainById = async (domainId, domainData) => {
    const current = await findDomainById(domainId);
    // Never trust externally supplied TLS plan/ownership state.
    const { tlsPlan: _ignoredTlsPlan, ...safeDomainData } = domainData;
    const next = {
        ...current,
        ...safeDomainData,
        host: safeDomainData.host?.trim() ?? current.host,
    };
    let tlsPlan = current.tlsPlan ?? null;
    if (tlsRelevantChanged(current, safeDomainData)) {
        tlsPlan = await planDomain({ ...next, tlsPlan: null });
    }
    else if (tlsPlan && next.https) {
        const target = await domainTarget(next);
        if (tlsPlan.hostname !== normalizeHost(next.host) ||
            tlsPlan.organizationId !== target.organizationId ||
            tlsPlan.serverId !== target.serverId) {
            tlsPlan = await planDomain({ ...next, tlsPlan: null });
        }
    }
    const domain = await db
        .update(domains)
        .set({
        ...safeDomainData,
        tlsPlan,
        ...(safeDomainData.host && { host: safeDomainData.host.trim() }),
    })
        .where(eq(domains.domainId, domainId))
        .returning();
    return domain[0];
};
export const removeDomainById = async (domainId) => {
    await findDomainById(domainId);
    const result = await db
        .delete(domains)
        .where(eq(domains.domainId, domainId))
        .returning();
    return result[0];
};
export const getDomainHost = (domain) => {
    return `${domain.https ? "https" : "http"}://${domain.host}`;
};
/**
 * Explains why public DNS validation is skipped, so the domain table can show a
 * reason that matches how the hostname is meant to resolve.
 */
const internalSkipReason = (scope) => {
    switch (scope) {
        case "lan":
            return "LAN hostname resolution depends on your local DNS or hosts configuration.";
        case "local":
            return ".local hostnames resolve over mDNS/Bonjour or your local DNS configuration.";
        case "localhost":
            return "Localhost is resolved by the machine itself, so public DNS does not apply.";
        default:
            return "Public DNS validation is not required for this internal hostname.";
    }
};
export const validateDomain = async (domain, expectedIps, serverId) => {
    const cleanDomain = domain.replace(/^https?:\/\//, "").split("/")[0] || "";
    const requirements = getDomainRequirements(cleanDomain);
    if (!requirements.requiresPublicDns) {
        return {
            isValid: true,
            skipped: true,
            reason: internalSkipReason(requirements.scope),
        };
    }
    try {
        // Remove protocol and path if present
        // Resolve the domain to get its IP
        const network = await networkContext(cleanDomain, serverId);
        const ips = [
            ...new Set([
                ...network.privateDns.addresses,
                ...network.publicDns.addresses,
            ]),
        ];
        if (!ips.length)
            return {
                network,
                isValid: false,
                error: `DNS: public ${network.publicDns.status}, private ${network.privateDns.status}`,
            };
        const resolvedIps = ips.map((ip) => ip.toString());
        // Check if any IP belongs to a CDN provider
        const cdnProvider = ips
            .map((ip) => detectCDNProvider(ip))
            .find((provider) => provider !== null);
        // If behind a CDN, we consider it valid but inform the user
        if (cdnProvider) {
            return {
                isValid: true,
                network,
                resolvedIp: resolvedIps.join(", "),
                cdnProvider: cdnProvider.displayName,
                error: cdnProvider.warningMessage,
            };
        }
        if (expectedIps && expectedIps.length > 0) {
            const isValid = resolvedIps.some((ip) => expectedIps.includes(ip));
            return {
                isValid,
                network,
                resolvedIp: resolvedIps.join(", "),
                error: !isValid
                    ? `Domain resolves to ${resolvedIps.join(", ")} but should point to ${expectedIps.join(" or ")}`
                    : undefined,
            };
        }
        // If no expected IP, just return the resolved IP
        return {
            isValid: true,
            network,
            resolvedIp: resolvedIps.join(", "),
        };
    }
    catch (error) {
        return {
            isValid: false,
            error: error instanceof Error ? error.message : "Failed to resolve domain",
        };
    }
};
export const getServerIpCandidates = async (serverId) => {
    const candidates = new Set();
    if (serverId) {
        const server = await findServerById(serverId);
        if (server.ipAddress) {
            candidates.add(server.ipAddress);
        }
        const [interfaceIps, publicIp] = await Promise.all([
            withTimeout(execAsyncRemote(serverId, "ip -o addr show scope global 2>/dev/null | awk '{print $4}' | cut -d/ -f1"), 7000),
            withTimeout(execAsyncRemote(serverId, "curl -fsS -m 5 https://ifconfig.me || curl -fsS -m 5 https://icanhazip.com"), 7000),
        ]);
        for (const output of [interfaceIps?.stdout, publicIp?.stdout]) {
            for (const detectedIp of parseIpCandidates(output)) {
                candidates.add(detectedIp);
            }
        }
    }
    else {
        const settings = await getWebServerSettings();
        if (settings?.serverIp) {
            candidates.add(settings.serverIp);
        }
        for (const addresses of Object.values(os.networkInterfaces())) {
            for (const address of addresses ?? []) {
                if (!address.internal && isIP(address.address)) {
                    candidates.add(address.address);
                }
            }
        }
        const publicIp = await withTimeout(getPublicIpWithFallback(), 7000);
        if (publicIp && isIP(publicIp)) {
            candidates.add(publicIp);
        }
    }
    return Array.from(candidates);
};
const parseIpCandidates = (output) => (output ?? "")
    .split(/\s+/)
    .map((candidate) => candidate.trim())
    .filter((candidate) => isIP(candidate) !== 0);
const withTimeout = (promise, ms) => {
    return Promise.race([
        promise,
        new Promise((resolve) => setTimeout(() => resolve(null), ms)),
    ]).catch(() => null);
};
