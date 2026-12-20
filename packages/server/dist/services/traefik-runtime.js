import fs from "node:fs";
import path from "node:path";
import { quote } from "shell-quote";
import { parse } from "yaml";
import { paths } from "../constants/index.js";
import { execAsync, execAsyncRemote } from "../utils/process/execAsync.js";
import { getRemoteDocker } from "../utils/servers/remote-docker.js";
import { hostnameMatchesCertificate, parseCertificate, } from "../utils/tls/certificate.js";
import { probeTlsEndpoint, } from "../utils/tls/runtime-probe.js";
import { inspectAcmeEmail } from "./acme-config.js";
export { probeTlsEndpoint } from "../utils/tls/runtime-probe.js";
/** Active acceptance check used after a certificate is deployed. */
export async function verifyTraefikTls(params) {
    return await probeTlsEndpoint({
        hostname: params.hostname,
        serverId: params.serverId,
        expectedCertificatePem: params.certificatePem,
        expectedFingerprint: params.expectedFingerprint,
        verificationContext: params.verificationContext,
        allowUntrustedChain: params.allowUntrustedChain ?? process.env.AETHER_MAILER_ACME_STAGING === "true",
    });
}
const MAX_CONFIG_FILES = 200;
const MAX_ACME_FILE_BYTES = 10 * 1024 * 1024;
const EXEC_TIMEOUT_MS = 15_000;
const asRecord = (value) => value && typeof value === "object" && !Array.isArray(value)
    ? value
    : null;
const asString = (value) => typeof value === "string" ? value : null;
const asStringArray = (value) => Array.isArray(value)
    ? value.filter((v) => typeof v === "string")
    : [];
const normalizeName = (name) => name.replace(/@[a-z0-9_-]+$/i, "");
const providerFromName = (name) => {
    const m = name.match(/@([a-z0-9_-]+)$/i);
    return m?.[1]?.toLowerCase() || "unknown";
};
const uniq = (items) => Array.from(new Set(items));
const safeReadLocalFile = async (filePath, maxBytes = MAX_ACME_FILE_BYTES) => {
    try {
        const stat = fs.statSync(filePath);
        if (!stat.isFile() || stat.size > maxBytes)
            return null;
        return fs.readFileSync(filePath, "utf8");
    }
    catch {
        return null;
    }
};
const safeReadRemoteFile = async (serverId, filePath, maxBytes = MAX_ACME_FILE_BYTES) => {
    try {
        // Limit bytes to avoid loading secrets/huge files into memory.
        const cmd = `if [ -f ${quote([filePath])} ]; then head -c ${maxBytes} ${quote([filePath])}; fi`;
        const { stdout } = await execAsyncRemote(serverId, cmd);
        return stdout || null;
    }
    catch {
        return null;
    }
};
const dockerExecText = async (serverId, containerName, command) => {
    try {
        if (serverId) {
            const { stdout } = await execAsyncRemote(serverId, `docker exec ${quote([containerName])} sh -lc ${quote([command])}`);
            return stdout;
        }
        const { stdout } = await execAsync(`docker exec ${quote([containerName])} sh -lc ${quote([command])}`, { timeoutMs: EXEC_TIMEOUT_MS });
        return stdout;
    }
    catch {
        return null;
    }
};
// Only inspect the trusted Traefik process, never an application's logs. An
// arbitrary hostname appearing somewhere in a log message is not sufficient.
export function httpAuthorizationFailure(logs, host) {
    return logs.split("\n").some((line) => {
        // biome-ignore lint/suspicious/noControlCharactersInRegex: strip ANSI escapes from Traefik logs
        const clean = line.replace(/\x1b\[[0-9;]*m/g, "");
        return (/Unable to obtain ACME certificate/i.test(clean) &&
            /urn:ietf:params:acme:error:(connection|unauthorized)/i.test(clean) &&
            clean.includes("/.well-known/acme-challenge/") &&
            (clean.includes(`domains=["${host}"]`) ||
                clean.includes(`domains=[\\"${host}\\"]`) ||
                clean.includes(`"domains":["${host}"]`)) &&
            /letsencrypt\.acme/.test(clean));
    });
}
export async function failedHttpAuthorization(host, serverId) {
    const command = "(docker logs --since 1h --tail 200 aether-mailer-traefik 2>&1 || docker service logs --since 1h --tail 200 aether-mailer-traefik 2>&1) | tail -c 131072";
    try {
        const { stdout } = serverId
            ? await execAsyncRemote(serverId, command)
            : await execAsync(command, { timeoutMs: 4000 });
        return httpAuthorizationFailure(stdout, host);
    }
    catch {
        return false;
    }
}
const fetchTraefikApi = async (serverId, containerName) => {
    // Try the internal Traefik API from inside the traefik container first (works even when not published).
    const base = "http://127.0.0.1:8080/api";
    const script = [
        `curl -fsS --max-time 5 ${base}/entrypoints || wget -qO- -T 5 ${base}/entrypoints || true`,
        `echo '---SPLIT---'`,
        `curl -fsS --max-time 5 ${base}/http/routers || wget -qO- -T 5 ${base}/http/routers || true`,
        `echo '---SPLIT---'`,
        `curl -fsS --max-time 5 ${base}/http/services || wget -qO- -T 5 ${base}/http/services || true`,
        `echo '---SPLIT---'`,
        `curl -fsS --max-time 5 ${base}/http/middlewares || wget -qO- -T 5 ${base}/http/middlewares || true`,
        `echo '---SPLIT---'`,
        `curl -fsS --max-time 5 ${base}/version || wget -qO- -T 5 ${base}/version || true`,
    ].join("; ");
    const out = await dockerExecText(serverId, containerName, script);
    if (!out)
        return null;
    const parts = out.split("---SPLIT---").map((p) => p.trim());
    const [overviewRaw, routersRaw, servicesRaw, middlewaresRaw, versionRaw] = parts;
    const parseJson = (s) => {
        if (!s)
            return null;
        try {
            return JSON.parse(s);
        }
        catch {
            return null;
        }
    };
    const routers = parseJson(routersRaw);
    const services = parseJson(servicesRaw);
    const middlewares = parseJson(middlewaresRaw);
    const entryPoints = parseJson(overviewRaw);
    const version = parseJson(versionRaw);
    if (!Array.isArray(routers) ||
        !Array.isArray(services) ||
        !Array.isArray(middlewares))
        return null;
    return {
        routers,
        services,
        middlewares,
        entryPoints: Array.isArray(entryPoints) ? entryPoints : [],
        version: version ?? undefined,
    };
};
export const getStaticConfig = async (serverId) => {
    const { MAIN_TRAEFIK_PATH } = paths(!!serverId);
    const configPath = path.join(MAIN_TRAEFIK_PATH, "traefik.yml");
    let raw = null;
    if (serverId) {
        raw = await safeReadRemoteFile(serverId, configPath, 2 * 1024 * 1024);
    }
    else {
        raw = await safeReadLocalFile(configPath, 2 * 1024 * 1024);
    }
    if (!raw)
        return { config: null, raw: null, parseError: false };
    try {
        const config = parse(raw) || null;
        return { config, raw, parseError: false };
    }
    catch {
        return { config: null, raw, parseError: true };
    }
};
const flattenFiles = (nodes) => nodes.flatMap((node) => {
    if (!node || typeof node !== "object")
        return [];
    if (node.type === "directory")
        return flattenFiles(node.children ?? []);
    return typeof node.name === "string" &&
        /\.(ya?ml)$/i.test(node.name) &&
        typeof node.id === "string"
        ? [node.id]
        : [];
});
export const getTraefikAcmeResolvers = (config) => {
    const resolvers = config?.certificatesResolvers ?? {};
    return Object.entries(resolvers).map(([name, value]) => {
        const acme = value?.acme;
        const challenge = acme?.httpChallenge
            ? "http"
            : acme?.tlsChallenge
                ? "tls"
                : acme?.dnsChallenge
                    ? "dns"
                    : "unknown";
        return {
            name,
            storage: asString(acme?.storage),
            caServer: asString(acme?.caServer),
            emailConfigured: inspectAcmeEmail(asString(acme?.email)).state === "configured",
            challenge,
        };
    });
};
const extractCertsFromAcmeObject = (obj, resolver, storePath) => {
    const out = [];
    if (!obj || typeof obj !== "object")
        return out;
    for (const [domainKey, value] of Object.entries(obj)) {
        if (!value || typeof value !== "object")
            continue;
        // Traefik acme.json formats: resolver -> { Certificates: [ { certificate, key, Store, domain:{main,sans} } ] }
        // or account object containing Certificates.
        const maybeCerts = value.Certificates;
        if (Array.isArray(maybeCerts)) {
            for (const certEntry of maybeCerts) {
                const parsed = parseAcmeCertEntry(certEntry, resolver, storePath, domainKey);
                if (parsed)
                    out.push(parsed);
            }
            continue;
        }
        // nested resolver map
        const nested = extractCertsFromAcmeObject(value, resolver, storePath);
        out.push(...nested);
    }
    return out;
};
const parseAcmeCertEntry = (entry, resolver, storePath, fallbackDomain) => {
    if (!entry || typeof entry !== "object")
        return null;
    const certB64 = typeof entry.certificate === "string" ? entry.certificate : null;
    if (!certB64)
        return null;
    try {
        const pem = Buffer.from(certB64, "base64").toString("utf8");
        if (!pem.includes("BEGIN CERTIFICATE"))
            return null;
        const info = parseCertificate(pem);
        const main = asString(entry?.domain?.main);
        const sans = asStringArray(entry?.domain?.sans);
        const domains = uniq([
            ...(main ? [main] : []),
            ...sans,
            ...info.hostnames,
            ...(fallbackDomain && fallbackDomain !== "Certificates"
                ? [fallbackDomain]
                : []),
        ].filter(Boolean));
        const now = Date.now();
        const daysUntilExpiration = Math.floor((info.notAfter.getTime() - now) / 86400000);
        const status = info.notAfter.getTime() < now
            ? "expired"
            : info.notBefore.getTime() > now
                ? "pending"
                : daysUntilExpiration <= 30
                    ? "expiring"
                    : "valid";
        return {
            id: `acme:${resolver}:${info.serialNumber}:${info.publicKeyFingerprint}`,
            source: "acme",
            resolver,
            storePath,
            subject: info.subject || null,
            issuer: info.issuer || null,
            commonName: info.commonName || null,
            sans: info.hostnames,
            notBefore: info.notBefore.toISOString(),
            notAfter: info.notAfter.toISOString(),
            fingerprint: info.publicKeyFingerprint,
            domains,
            usedByRouters: [],
            status,
            daysUntilExpiration,
            managedCertificateId: null,
        };
    }
    catch {
        return null;
    }
};
export const readAcmeCertificates = async (serverId, resolvers) => {
    const certificates = [];
    const errors = [];
    for (const resolver of resolvers) {
        if (!resolver.storage)
            continue;
        const storagePath = resolver.storage;
        const raw = serverId
            ? await safeReadRemoteFile(serverId, storagePath)
            : await safeReadLocalFile(storagePath);
        if (!raw) {
            // Missing/empty/unreadable is normal before first issuance; only report as info.
            errors.push({
                severity: "info",
                message: `ACME store not readable or empty for resolver '${resolver.name}' (${storagePath}).`,
                source: "acme",
            });
            continue;
        }
        let json;
        try {
            json = JSON.parse(raw);
        }
        catch {
            errors.push({
                severity: "warning",
                message: `ACME store for resolver '${resolver.name}' is not valid JSON.`,
                source: "acme",
            });
            continue;
        }
        // Traefik formats vary: { letsencrypt: { Certificates: [...] } } or { letsencrypt: { Account, Certificates } }
        const direct = json?.[resolver.name] ?? json?.[resolver.name.toLowerCase()] ?? json;
        const items = extractCertsFromAcmeObject({ [resolver.name]: direct }, resolver.name, storagePath);
        // de-dupe
        for (const item of items) {
            if (!certificates.some((c) => c.fingerprint === item.fingerprint &&
                c.resolver === item.resolver &&
                c.notAfter === item.notAfter)) {
                certificates.push(item);
            }
        }
    }
    return { certificates, errors };
};
const scanDynamicConfig = async (serverId) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths(!!serverId);
    const { readDirectory } = await import("./settings.js");
    const root = await readDirectory(DYNAMIC_TRAEFIK_PATH, serverId ?? undefined);
    const all = flattenFiles(root);
    const configFiles = all.slice(0, MAX_CONFIG_FILES);
    let parseErrors = 0;
    const routers = [];
    const services = [];
    const middlewares = [];
    const fileCertificates = [];
    for (const file of configFiles) {
        const content = serverId
            ? await safeReadRemoteFile(serverId, file, 2 * 1024 * 1024)
            : await safeReadLocalFile(file, 2 * 1024 * 1024);
        if (!content)
            continue;
        let parsed;
        try {
            parsed = parse(content);
        }
        catch {
            parseErrors++;
            continue;
        }
        const config = asRecord(parsed);
        if (!config)
            continue;
        const http = asRecord(config.http) ?? {};
        for (const [name, rawRouter] of Object.entries(asRecord(http.routers) ?? {})) {
            const router = asRecord(rawRouter);
            if (!router)
                continue;
            routers.push({
                name,
                provider: "file",
                rule: asString(router.rule),
                entryPoints: asStringArray(router.entryPoints),
                service: asString(router.service),
                middlewares: asStringArray(router.middlewares),
                tls: Boolean(router.tls),
                status: "unknown",
                using: asStringArray(router.entryPoints),
                error: null,
            });
        }
        for (const [name, rawService] of Object.entries(asRecord(http.services) ?? {})) {
            const service = asRecord(rawService);
            if (!service)
                continue;
            const type = Object.keys(service)[0] ?? "unknown";
            const lb = asRecord(service.loadBalancer);
            const servers = Array.isArray(lb?.servers) ? lb?.servers : null;
            services.push({
                name,
                provider: "file",
                type,
                status: "unknown",
                serverCount: servers ? servers.length : null,
            });
        }
        for (const [name, rawMw] of Object.entries(asRecord(http.middlewares) ?? {})) {
            const mw = asRecord(rawMw);
            if (!mw)
                continue;
            middlewares.push({
                name,
                type: Object.keys(mw)[0] ?? "unknown",
                provider: "file",
            });
        }
        const tls = asRecord(config.tls);
        const certs = Array.isArray(tls?.certificates) ? tls?.certificates : [];
        for (const c of certs) {
            const cert = asRecord(c);
            const certFile = asString(cert?.certFile);
            if (!certFile)
                continue;
            const pem = serverId
                ? await safeReadRemoteFile(serverId, certFile, 512 * 1024)
                : await safeReadLocalFile(certFile, 512 * 1024);
            if (!pem?.includes("BEGIN CERTIFICATE"))
                continue;
            try {
                const info = parseCertificate(pem);
                const now = Date.now();
                const daysUntilExpiration = Math.floor((info.notAfter.getTime() - now) / 86400000);
                fileCertificates.push({
                    id: `file:${certFile}:${info.serialNumber}`,
                    source: "file",
                    resolver: null,
                    storePath: certFile,
                    subject: info.subject || null,
                    issuer: info.issuer || null,
                    commonName: info.commonName || null,
                    sans: info.hostnames,
                    notBefore: info.notBefore.toISOString(),
                    notAfter: info.notAfter.toISOString(),
                    fingerprint: info.publicKeyFingerprint,
                    domains: info.hostnames,
                    usedByRouters: [],
                    status: info.notAfter.getTime() < now
                        ? "expired"
                        : info.notBefore.getTime() > now
                            ? "pending"
                            : daysUntilExpiration <= 30
                                ? "expiring"
                                : "valid",
                    daysUntilExpiration,
                    managedCertificateId: null,
                });
            }
            catch {
                // ignore invalid cert file content in inventory
            }
        }
    }
    return {
        routers,
        services,
        middlewares,
        fileCertificates,
        configFileCount: all.length,
        configFileLimitReached: all.length > MAX_CONFIG_FILES,
        parseErrors,
    };
};
const dockerLabelRouters = async (serverId) => {
    try {
        const docker = await getRemoteDocker(serverId);
        const containers = await docker.listContainers({ all: false }); // only running containers
        const routers = [];
        for (const container of containers) {
            const labels = container.Labels ?? {};
            const routerNames = new Set();
            for (const key of Object.keys(labels)) {
                const m = key.match(/^traefik\.http\.routers\.([^.]+)\./i);
                if (m?.[1])
                    routerNames.add(m[1]);
            }
            for (const name of routerNames) {
                const prefix = `traefik.http.routers.${name}.`;
                const get = (k) => labels[`${prefix}${k}`];
                routers.push({
                    name,
                    provider: "docker",
                    rule: get("rule") ?? null,
                    entryPoints: (get("entrypoints") ?? "")
                        .split(",")
                        .map((v) => v.trim())
                        .filter(Boolean),
                    service: get("service") ?? null,
                    middlewares: (get("middlewares") ?? "")
                        .split(",")
                        .map((v) => v.trim())
                        .filter(Boolean),
                    tls: get("tls") === "true" ||
                        Object.keys(labels).some((k) => k.startsWith(`${prefix}tls.`)),
                    status: "unknown",
                    using: [],
                    error: null,
                });
            }
        }
        return routers;
    }
    catch {
        return [];
    }
};
export const getTraefikRuntimeOverview = async (serverId, runtimeOnly = false) => {
    const checkedAt = new Date().toISOString();
    const issues = [];
    let status = "unavailable";
    let version = null;
    let message = null;
    let containerName = "aether-mailer-traefik";
    const { config: staticConfig, parseError } = await getStaticConfig(serverId);
    const configParseErrors = parseError ? 1 : 0;
    let entryPoints = staticConfig?.entryPoints && typeof staticConfig.entryPoints === "object"
        ? Object.entries(staticConfig.entryPoints).map(([name, value]) => ({
            name,
            address: asString(value?.address),
        }))
        : [];
    const acmeResolvers = getTraefikAcmeResolvers(staticConfig);
    try {
        const docker = await getRemoteDocker(serverId);
        try {
            const container = await docker.getContainer("aether-mailer-traefik").inspect();
            if (container.State?.Running) {
                status = "running";
                version = container.Config?.Image ?? null;
            }
            else {
                status = "stopped";
                message = "Traefik container exists but is not running.";
            }
        }
        catch {
            try {
                const service = await docker.getService("aether-mailer-traefik").inspect();
                const tasks = await docker.listTasks({
                    filters: { service: [service.ID], desiredState: ["running"] },
                });
                if (tasks.length > 0) {
                    containerName =
                        tasks[0]?.Status?.ContainerStatus?.ContainerID || containerName;
                    status = "running";
                    version = service.Spec?.TaskTemplate?.ContainerSpec?.Image ?? null;
                }
                else {
                    status = "stopped";
                    message = "Traefik service exists but has no running tasks.";
                }
            }
            catch {
                status = "unavailable";
                message = "Traefik container/service not found on the selected server.";
            }
        }
    }
    catch (error) {
        status = "unavailable";
        message =
            error instanceof Error
                ? error.message
                : "Could not inspect Traefik runtime.";
    }
    const runtime = status === "running"
        ? await fetchTraefikApi(serverId, containerName)
        : null;
    const runtimeAvailable = !!runtime;
    if (runtime?.entryPoints.length) {
        entryPoints = runtime.entryPoints.map(({ name, address }) => ({
            name,
            address: asString(address),
        }));
    }
    const dynamic = runtimeOnly
        ? {
            routers: [],
            services: [],
            middlewares: [],
            fileCertificates: [],
            parseErrors: 0,
            configFileCount: 0,
            configFileLimitReached: false,
        }
        : await scanDynamicConfig(serverId);
    const dockerRouters = runtime || runtimeOnly ? [] : await dockerLabelRouters(serverId);
    let routers = [];
    let services = [];
    let middlewares = [];
    if (runtime) {
        routers = runtime.routers.map((r) => ({
            name: asString(r.name) ?? "unknown",
            provider: asString(r.provider) ?? providerFromName(asString(r.name) ?? ""),
            rule: asString(r.rule),
            entryPoints: asStringArray(r.entryPoints ?? r.entrypoints),
            service: asString(r.service),
            middlewares: asStringArray(r.middlewares),
            tls: Boolean(r.tls),
            certResolver: asString(r.tls?.certResolver),
            status: asString(r.status) || "unknown",
            using: asStringArray(r.using),
            error: Array.isArray(r.error) ? r.error.join("; ") : asString(r.error),
        }));
    }
    else {
        routers = [...dynamic.routers, ...dockerRouters];
        if (status === "running") {
            issues.push({
                severity: "warning",
                message: "Traefik runtime API was not reachable; showing declared configuration only.",
                source: "traefik-api",
            });
        }
    }
    if (runtime) {
        services = runtime.services.map((s) => ({
            name: asString(s.name) ?? "unknown",
            provider: asString(s.provider) ?? providerFromName(asString(s.name) ?? ""),
            type: asString(s.type) ||
                Object.keys(s.loadBalancer
                    ? { loadBalancer: true }
                    : s.weighted
                        ? { weighted: true }
                        : s.mirroring
                            ? { mirroring: true }
                            : {}).at(0) ||
                "unknown",
            status: asString(s.status) || "unknown",
            serverCount: Array.isArray(s?.loadBalancer?.servers)
                ? s.loadBalancer.servers.length
                : null,
            serverStatus: asRecord(s.serverStatus),
            usedBy: asStringArray(s.usedBy),
        }));
    }
    else {
        services = dynamic.services;
    }
    if (runtime) {
        middlewares = runtime.middlewares.map((m) => ({
            name: asString(m.name) ?? "unknown",
            status: asString(m.status) ?? "unknown",
            type: asString(m.type) ||
                Object.keys(m).find((k) => !["name", "provider", "status", "usedBy", "error"].includes(k)) ||
                "unknown",
            provider: asString(m.provider) ?? providerFromName(asString(m.name) ?? ""),
        }));
    }
    else {
        middlewares = dynamic.middlewares;
    }
    if (runtime?.version?.Version && !version)
        version = String(runtime.version.Version);
    // Certificates from ACME stores + file-provider TLS certs.
    const acme = runtimeOnly
        ? { certificates: [], errors: [] }
        : await readAcmeCertificates(serverId, acmeResolvers);
    const certificates = [...acme.certificates, ...dynamic.fileCertificates];
    const certificateErrors = acme.errors;
    // Associate certs to routers by hostname coverage.
    for (const cert of certificates) {
        const covered = new Set();
        for (const router of routers) {
            const hostMatches = (router.rule || "").match(/Host\(([^)]+)\)/gi) || [];
            const hosts = hostMatches.flatMap((m) => m.match(/`([^`]+)`/g)?.map((s) => s.replace(/`/g, "")) || []);
            if (hosts.some((h) => cert.domains.some((d) => hostnameMatchesCertificate(h, d)))) {
                covered.add(router.name);
            }
        }
        cert.usedByRouters = Array.from(covered);
    }
    // Runtime issues
    for (const router of routers) {
        if (router.status === "disabled" || router.error) {
            issues.push({
                severity: "error",
                message: `Router ${router.name} is ${router.status}${router.error ? `: ${router.error}` : ""}.`,
                source: "router",
            });
        }
        if (router.tls &&
            !router.using?.length &&
            router.entryPoints.length === 0) {
            issues.push({
                severity: "warning",
                message: `Router ${router.name} has TLS configured but no entrypoint.`,
                source: "router",
            });
        }
    }
    for (const cert of certificates) {
        if (cert.status === "expired")
            issues.push({
                severity: "error",
                message: `Certificate ${cert.domains[0] || cert.commonName || cert.id} is expired.`,
                source: "certificate",
            });
        if (cert.status === "expiring")
            issues.push({
                severity: "warning",
                message: `Certificate ${cert.domains[0] || cert.commonName || cert.id} expires in ${cert.daysUntilExpiration ?? "?"} days.`,
                source: "certificate",
            });
    }
    for (const r of acmeResolvers) {
        if (!r.emailConfigured)
            issues.push({
                severity: "warning",
                message: `ACME resolver '${r.name}' uses a placeholder/empty email; Let's Encrypt may reject issuance.`,
                source: "acme",
            });
    }
    const staticApi = asRecord(asRecord(staticConfig)?.api);
    if (staticApi?.insecure === true) {
        issues.push({
            severity: "warning",
            message: "Traefik API is enabled insecurely (api.insecure=true). Keep port 8080 unpublished and reachable only from the internal Traefik container network.",
            source: "security",
        });
    }
    if (!staticConfig && configParseErrors > 0) {
        issues.push({
            severity: "error",
            message: "Traefik static configuration is invalid.",
            source: "configuration",
        });
    }
    return {
        status,
        version,
        message,
        entryPoints,
        routers,
        services,
        middlewares,
        issues,
        acmeResolvers,
        certificates,
        certificateErrors,
        configFileCount: dynamic.configFileCount,
        configFileLimitReached: dynamic.configFileLimitReached,
        configParseErrors: dynamic.parseErrors + configParseErrors,
        runtimeAvailable,
        checkedAt,
    };
};
export const findTraefikRuntimeRouterForHost = async (serverId, host, pathPrefix = "/") => {
    const overview = await getTraefikRuntimeOverview(serverId);
    const hostNorm = host.toLowerCase();
    const matches = overview.routers.filter((r) => {
        const rule = (r.rule || "").toLowerCase();
        const hostOk = rule.includes(`host(\`${hostNorm}\`)`) ||
            rule.includes(`host(\`${host}\`)`);
        const pathOk = !pathPrefix ||
            pathPrefix === "/" ||
            rule.includes(`pathprefix(\`${pathPrefix.toLowerCase()}\`)`);
        return hostOk && pathOk;
    });
    return { overview, matches };
};
export const validateTraefikRoutingConfig = async (params) => {
    const { config } = await getStaticConfig(params.serverId);
    const issues = [];
    const entrypoints = config?.entryPoints
        ? Object.keys(config.entryPoints)
        : [];
    if (params.entrypoint &&
        entrypoints.length > 0 &&
        !entrypoints.includes(params.entrypoint)) {
        issues.push(`Entrypoint '${params.entrypoint}' does not exist on Traefik (available: ${entrypoints.join(", ")}).`);
    }
    const resolvers = config?.certificatesResolvers
        ? Object.keys(config.certificatesResolvers)
        : [];
    if (params.https !== false &&
        !params.fileCertificate &&
        params.certificateType === "letsencrypt") {
        if (!resolvers.includes("letsencrypt")) {
            issues.push("ACME_RESOLVER_NOT_CONFIGURED");
        }
        else {
            const acme = config?.certificatesResolvers?.letsencrypt?.acme;
            const { resolveAcmeEmail } = await import("./acme-config.js");
            const resolved = await resolveAcmeEmail(params.serverId ?? null, params.letsEncryptEmail);
            if (resolved.state === "missing") {
                issues.push("ACME_EMAIL_NOT_CONFIGURED");
            }
            else if (resolved.state === "invalid") {
                issues.push("ACME_EMAIL_INVALID");
            }
            else if (!resolved.traefikEmail ||
                resolved.traefikEmail.toLowerCase() !== resolved.email?.toLowerCase()) {
                issues.push("ACME_EMAIL_CONFIGURATION_MISMATCH");
            }
            if (acme?.httpChallenge?.entryPoint &&
                entrypoints.length > 0 &&
                !entrypoints.includes(acme.httpChallenge.entryPoint)) {
                issues.push(`ACME HTTP challenge entrypoint '${acme.httpChallenge.entryPoint}' does not exist on Traefik.`);
            }
        }
    }
    if (params.https !== false &&
        !params.fileCertificate &&
        params.certificateType === "custom" &&
        params.certResolver) {
        // For custom resolvers we only fail when we can prove it's missing from static config.
        if (config && !resolvers.includes(params.certResolver)) {
            issues.push(`Certificate resolver '${params.certResolver}' is not configured on Traefik static config.`);
        }
    }
    return {
        ok: issues.length === 0,
        issues,
        entrypoints,
        resolvers,
        configPresent: !!config,
    };
};
export const isSensitiveTraefikPath = (filePath) => {
    const normalized = filePath.replace(/\\/g, "/").toLowerCase();
    const base = path.posix.basename(normalized);
    if (base === "acme.json" ||
        base.endsWith(".key") ||
        base.endsWith(".pem") ||
        base.includes("private"))
        return true;
    if (normalized.includes("/acme"))
        return true;
    return false;
};
export const redactTraefikConfigContent = (filePath, content) => {
    if (!isSensitiveTraefikPath(filePath))
        return content;
    // Never return private keys or ACME account material.
    if (content.includes("BEGIN") && content.includes("PRIVATE KEY")) {
        return "[REDACTED: private key material]";
    }
    if (filePath.toLowerCase().endsWith("acme.json")) {
        try {
            const json = JSON.parse(content);
            const redacted = redactAcmeJson(json);
            return JSON.stringify(redacted, null, 2);
        }
        catch {
            return "[REDACTED: ACME store content]";
        }
    }
    return "[REDACTED: sensitive certificate material]";
};
const redactAcmeJson = (value) => {
    if (Array.isArray(value))
        return value.map(redactAcmeJson);
    if (!value || typeof value !== "object")
        return value;
    const out = {};
    for (const [k, v] of Object.entries(value)) {
        const lower = k.toLowerCase();
        if ([
            "key",
            "privatekey",
            "account",
            "registration",
            "email",
            "uri",
            "hmacencoded",
            "kid",
        ].includes(lower)) {
            out[k] = "[REDACTED]";
            continue;
        }
        if (lower === "certificate" && typeof v === "string") {
            out[k] = `[REDACTED_CERTIFICATE base64_len=${v.length}]`;
            continue;
        }
        out[k] = redactAcmeJson(v);
    }
    return out;
};
