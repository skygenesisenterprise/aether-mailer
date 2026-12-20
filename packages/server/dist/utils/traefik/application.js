import { createHash, randomUUID } from "node:crypto";
import fs, { createReadStream } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { paths } from "../../constants/index.js";
import { quote } from "shell-quote";
import { parse, stringify } from "yaml";
import { execAsync, execAsyncRemote, writeFileRemote, } from "../process/execAsync.js";
import { withTraefikLock } from "./lock.js";
import { formatConfigIssues, parseAndValidateTraefikYaml, validateTraefikConfig, } from "./validation.js";
export const createTraefikConfig = (appName) => {
    const defaultPort = 3000;
    const serviceURLDefault = `http://${appName}:${defaultPort}`;
    const domainDefault = `Host(\`${appName}.docker.localhost\`)`;
    const config = {
        http: {
            routers: {
                ...(process.env.NODE_ENV === "production"
                    ? {}
                    : {
                        [`${appName}-router-1`]: {
                            rule: domainDefault,
                            service: `${appName}-service-1`,
                            entryPoints: ["web"],
                        },
                    }),
            },
            services: {
                ...(process.env.NODE_ENV === "production"
                    ? {}
                    : {
                        [`${appName}-service-1`]: {
                            loadBalancer: {
                                servers: [{ url: serviceURLDefault }],
                                passHostHeader: true,
                            },
                        },
                    }),
            },
        },
    };
    const yamlStr = stringify(config);
    const { DYNAMIC_TRAEFIK_PATH } = paths();
    atomicWriteLocal(path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`), yamlStr);
};
export const removeTraefikConfig = async (appName, serverId) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths(!!serverId);
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
    const command = `rm -f ${quote([configPath])}`;
    if (serverId) {
        await execAsyncRemote(serverId, command);
    }
    else {
        await execAsync(command);
    }
};
export const removeTraefikConfigRemote = async (appName, serverId) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths(true);
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
    await execAsyncRemote(serverId, `rm -f ${quote([configPath])}`);
};
export const loadOrCreateConfig = (appName) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths();
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
    if (fs.existsSync(configPath)) {
        const yamlStr = fs.readFileSync(configPath, "utf8");
        const parsedConfig = parse(yamlStr) || {
            http: { routers: {}, services: {} },
        };
        return parsedConfig;
    }
    return { http: { routers: {}, services: {} } };
};
export const loadOrCreateConfigRemote = async (serverId, appName) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths(true);
    const fileConfig = { http: { routers: {}, services: {} } };
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
    try {
        const { stdout } = await execAsyncRemote(serverId, `cat ${quote([configPath])}`);
        if (!stdout)
            return fileConfig;
        const parsedConfig = parse(stdout) || {
            http: { routers: {}, services: {} },
        };
        return parsedConfig;
    }
    catch {
        return fileConfig;
    }
};
export const readConfig = (appName) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths();
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
    if (fs.existsSync(configPath)) {
        const yamlStr = fs.readFileSync(configPath, "utf8");
        return yamlStr;
    }
    return null;
};
const readRemotePath = async (serverId, configPath) => {
    try {
        const { stdout } = await execAsyncRemote(serverId, `cat ${quote([configPath])}`);
        return stdout || null;
    }
    catch {
        return null;
    }
};
export const readRemoteConfig = async (serverId, appName) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths(true);
    return await readRemotePath(serverId, path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`));
};
export const readMonitoringConfig = async (readAll = false) => {
    const { DYNAMIC_TRAEFIK_PATH } = paths();
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, "access.log");
    if (fs.existsSync(configPath)) {
        if (!readAll) {
            // Read first 500 lines using streams
            let content = "";
            let validCount = 0;
            const fileStream = createReadStream(configPath, { encoding: "utf8" });
            const readline = createInterface({
                input: fileStream,
                crlfDelay: Number.POSITIVE_INFINITY,
            });
            for await (const line of readline) {
                try {
                    const trimmed = line.trim();
                    if (trimmed !== "" &&
                        trimmed.startsWith("{") &&
                        trimmed.endsWith("}")) {
                        const log = JSON.parse(trimmed);
                        // Exclude Aether Mailer service app and Dashboard requests
                        if (log.ServiceName !== "aether-mailer-service-app@file") {
                            content += `${line}\n`;
                            validCount++;
                            if (validCount >= 500) {
                                break;
                            }
                        }
                    }
                }
                catch {
                    // Ignore invalid JSON
                }
            }
            return content;
        }
        return fs.readFileSync(configPath, "utf8");
    }
    return null;
};
const isSensitiveTraefikConfigPath = (filePath) => {
    const normalized = filePath.replace(/\\/g, "/").toLowerCase();
    const base = path.posix.basename(normalized);
    if (base === "acme.json" || base.endsWith(".key") || base.endsWith(".pem") || base.includes("privkey"))
        return true;
    return normalized.includes("/acme");
};
const redactSensitiveTraefikContent = (filePath, content) => {
    if (!isSensitiveTraefikConfigPath(filePath))
        return content;
    if (filePath.toLowerCase().endsWith("acme.json")) {
        try {
            const json = JSON.parse(content);
            const redact = (value) => {
                if (Array.isArray(value))
                    return value.map(redact);
                if (!value || typeof value !== "object")
                    return value;
                const out = {};
                for (const [k, v] of Object.entries(value)) {
                    const lower = k.toLowerCase();
                    if (["key", "privatekey", "account", "registration", "email", "uri", "hmacencoded", "kid", "token"].includes(lower)) {
                        out[k] = "[REDACTED]";
                        continue;
                    }
                    if (lower === "certificate" && typeof v === "string") {
                        out[k] = `[REDACTED_CERTIFICATE base64_len=${v.length}]`;
                        continue;
                    }
                    out[k] = redact(v);
                }
                return out;
            };
            return JSON.stringify(redact(json), null, 2);
        }
        catch {
            return "[REDACTED: ACME store content]";
        }
    }
    if (content.includes("PRIVATE KEY"))
        return "[REDACTED: private key material]";
    return "[REDACTED: sensitive certificate material]";
};
export const readConfigInPath = async (pathFile, serverId) => {
    const configPath = await resolveTraefikConfigPath(pathFile, !!serverId, "read", serverId);
    if (serverId) {
        const { stdout } = await execAsyncRemote(serverId, `cat ${quote([configPath])}`);
        if (!stdout)
            return null;
        return redactSensitiveTraefikContent(configPath, stdout);
    }
    if (fs.existsSync(configPath)) {
        const yamlStr = fs.readFileSync(configPath, "utf8");
        return redactSensitiveTraefikContent(configPath, yamlStr);
    }
    return null;
};
export const atomicWriteLocal = (configPath, content) => {
    const dir = path.dirname(configPath);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${configPath}.${randomUUID()}.tmp`;
    try {
        fs.writeFileSync(tmp, content, { encoding: "utf8", mode: 0o600, flag: "wx" });
        fs.renameSync(tmp, configPath);
    }
    catch (error) {
        try {
            if (fs.existsSync(tmp))
                fs.rmSync(tmp, { force: true });
        }
        catch { }
        throw error;
    }
};
const assertValidYaml = (content) => {
    const validation = parseAndValidateTraefikYaml(content);
    if (!validation.ok)
        throw new Error(formatConfigIssues(validation.errors));
    return validation;
};
export const writeConfig = async (appName, traefikConfig) => {
    const validation = assertValidYaml(traefikConfig);
    await applyTraefikConfig(validation.config, appName, {});
};
export const writeConfigRemote = async (serverId, appName, traefikConfig) => {
    const validation = assertValidYaml(traefikConfig);
    await applyTraefikConfig(validation.config, appName, { serverId });
};
/**
 * Resolves a user supplied Traefik file path and rejects anything that escapes
 * the Traefik configuration directory. Without this check a `traefikFiles: write`
 * permission would allow overwriting any file the Aether Mailer process can write
 * (compose files, .env, authorized_keys) via `../../..` or an absolute path.
 *
 * Reads may also target the static `traefik.yml`, which the diagnostics view
 * needs to report entrypoints and resolvers. Writes are confined to the dynamic
 * directory and can never touch the static config that defines the ACME
 * resolvers.
 *
 * Remote servers get the same check against their own path under /etc/aether-mailer.
 */
const pathIsInside = (root, target, separator = path.sep) => target === root ||
    (target.startsWith(root) && target[root.length] === separator);
/**
 * Resolve symlinks on the deepest existing ancestor before containment checks.
 * `path.resolve` alone is not enough: a symlinked directory inside the Traefik
 * tree can point at /etc, authorized_keys or the compose files.
 */
const localRealPath = (root, target) => {
    const realRoot = fs.existsSync(root) ? fs.realpathSync(root) : root;
    let ancestor = target;
    while (!fs.existsSync(ancestor) && ancestor !== path.dirname(ancestor)) {
        ancestor = path.dirname(ancestor);
    }
    if (!fs.existsSync(ancestor)) {
        throw new Error("Cannot resolve Traefik configuration path");
    }
    const realAncestor = fs.realpathSync(ancestor);
    return path.resolve(realAncestor, path.relative(ancestor, target));
};
export const resolveTraefikConfigPath = async (pathFile, isServer = false, mode = "read", serverId) => {
    const { MAIN_TRAEFIK_PATH } = paths(isServer);
    const root = path.resolve(MAIN_TRAEFIK_PATH);
    const resolved = path.resolve(root, pathFile);
    if (!pathIsInside(root, resolved)) {
        throw new Error(`Path must stay inside the Traefik configuration directory (${root})`);
    }
    // Allow reading common Traefik config/storage files in this directory.
    // Writes remain limited to YAML config files below.
    if (mode === "read") {
        if (!/\.(ya?ml|json|toml)$/i.test(resolved)) {
            throw new Error("Path must point to a Traefik configuration file");
        }
    }
    else if (!/\.ya?ml$/i.test(resolved)) {
        throw new Error("Path must point to a YAML configuration file");
    }
    if (isServer) {
        if (!serverId)
            throw new Error("SERVER_REQUIRED");
        const [realRoot, realTarget] = await Promise.all([
            execAsyncRemote(serverId, `readlink -f -- ${quote([root])}`),
            execAsyncRemote(serverId, `readlink -f -- ${quote([resolved])}`),
        ]);
        if (!pathIsInside(realRoot.stdout.trim(), realTarget.stdout.trim(), "/") ||
            realTarget.stdout.trim().includes("\n")) {
            throw new Error(`Path must stay inside the Traefik configuration directory (${root})`);
        }
        return resolved;
    }
    if (!pathIsInside(fs.existsSync(root) ? fs.realpathSync(root) : root, localRealPath(root, resolved))) {
        throw new Error(`Path must stay inside the Traefik configuration directory (${root})`);
    }
    return resolved;
};
export const writeTraefikConfigInPath = async (pathFile, traefikConfig, serverId) => {
    const configPath = await resolveTraefikConfigPath(pathFile, !!serverId, "write", serverId);
    if (isSensitiveTraefikConfigPath(configPath)) {
        throw new Error("Sensitive Traefik files cannot be edited through the file editor");
    }
    assertValidYaml(traefikConfig);
    await withTraefikLock({ serverId, resource: `file:${path.basename(configPath, path.extname(configPath))}` }, async () => {
        const previous = serverId
            ? await readRemotePath(serverId, configPath)
            : fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : null;
        try {
            if (serverId) {
                await writeFileRemote(serverId, configPath, traefikConfig);
            }
            else {
                atomicWriteLocal(configPath, traefikConfig);
            }
            const applied = serverId
                ? await readRemotePath(serverId, configPath)
                : fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : null;
            if (applied === null || !parseAndValidateTraefikYaml(applied).ok) {
                throw new Error("CONFIGURATION_NOT_APPLIED");
            }
        }
        catch (error) {
            try {
                if (previous === null)
                    await removeTraefikConfig(path.basename(configPath, path.extname(configPath)), serverId);
                else if (serverId)
                    await writeFileRemote(serverId, configPath, previous);
                else
                    atomicWriteLocal(configPath, previous);
            }
            catch {
                throw new Error(`ROLLBACK_FAILED: ${error instanceof Error ? error.message : String(error)}`);
            }
            throw error;
        }
    });
};
const writeTraefikConfigFile = (traefikConfig, appName) => {
    const validation = validateTraefikConfig(traefikConfig);
    if (!validation.ok)
        throw new Error(formatConfigIssues(validation.errors));
    const { DYNAMIC_TRAEFIK_PATH } = paths();
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
    const yamlStr = stringify(traefikConfig);
    atomicWriteLocal(configPath, yamlStr);
};
const writeTraefikConfigRemoteFile = async (traefikConfig, appName, serverId) => {
    const validation = validateTraefikConfig(traefikConfig);
    if (!validation.ok)
        throw new Error(formatConfigIssues(validation.errors));
    const { DYNAMIC_TRAEFIK_PATH } = paths(true);
    const configPath = path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
    const yamlStr = stringify(traefikConfig);
    await writeFileRemote(serverId, configPath, yamlStr);
};
const hasEntries = (value) => {
    if (Array.isArray(value))
        return value.length > 0;
    if (value && typeof value === "object")
        return Object.keys(value).length > 0;
    return value !== undefined && value !== null && value !== "";
};
/**
 * A dynamic configuration is empty only when it contains no supported resource
 * at all. Middleware-only, TLS-only, TCP-only and UDP-only files are valid and
 * must never be deleted as if they were empty routers/services.
 */
export const hasMeaningfulTraefikResources = (traefikConfig) => {
    const record = traefikConfig;
    for (const sectionName of ["http", "tcp", "udp"]) {
        const section = record[sectionName];
        if (!section || typeof section !== "object")
            continue;
        for (const value of Object.values(section)) {
            if (hasEntries(value))
                return true;
        }
    }
    const tls = record.tls;
    if (tls && typeof tls === "object") {
        for (const value of Object.values(tls)) {
            if (hasEntries(value))
                return true;
        }
    }
    for (const [key, value] of Object.entries(record)) {
        if (["http", "tcp", "udp", "tls"].includes(key))
            continue;
        if (hasEntries(value))
            return true;
    }
    return false;
};
const writeAppTraefikConfigFile = async (traefikConfig, appName, serverId) => {
    if (!hasMeaningfulTraefikResources(traefikConfig)) {
        await removeTraefikConfig(appName, serverId);
        return;
    }
    if (serverId) {
        await writeTraefikConfigRemoteFile(traefikConfig, appName, serverId);
    }
    else {
        writeTraefikConfigFile(traefikConfig, appName);
    }
};
const LAST_GOOD_SUFFIX = ".last-good";
const CANDIDATE_SUFFIX = ".candidate";
const configFilePath = (appName, serverId) => path.join(paths(!!serverId).DYNAMIC_TRAEFIK_PATH, `${appName}.yml`);
const readCurrentConfig = async (appName, serverId) => {
    if (serverId)
        return await readRemoteConfig(serverId, appName);
    const configPath = configFilePath(appName);
    return fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : null;
};
const writeSnapshot = async (remotePath, content, serverId) => {
    if (serverId) {
        const tmp = `${remotePath}.${randomUUID()}.tmp`;
        const encoded = Buffer.from(content, "utf8").toString("base64");
        await execAsyncRemote(serverId, `set -eu; umask 077; printf '%s' ${quote([encoded])} | base64 -d > ${quote([tmp])} && mv -fT ${quote([tmp])} ${quote([remotePath])}`);
    }
    else {
        atomicWriteLocal(remotePath, content);
    }
};
const removeSnapshot = async (remotePath, serverId) => {
    try {
        if (serverId)
            await execAsyncRemote(serverId, `rm -f ${quote([remotePath])}`);
        else if (fs.existsSync(remotePath))
            fs.rmSync(remotePath, { force: true });
    }
    catch {
        // Best-effort cleanup of candidate/temp snapshots.
    }
};
const restoreConfig = async (appName, previous, serverId) => {
    if (previous === null) {
        await removeTraefikConfig(appName, serverId);
    }
    else if (serverId) {
        await writeFileRemote(serverId, configFilePath(appName, serverId), previous);
    }
    else {
        atomicWriteLocal(configFilePath(appName), previous);
    }
    // Verify the rollback itself by reading the file back.
    if ((await readCurrentConfig(appName, serverId)) !== previous)
        throw new Error("ROLLBACK_FAILED");
};
/**
 * Generate → validate → resource-locked atomic apply → observe → LKG commit/rollback.
 *
 * The last-known-good snapshot is only updated after the candidate passed its
 * verification. A failed verification restores the previous configuration and
 * keeps the previous LKG intact. Rollback is read back and reported if it fails.
 */
const isRuntimeVerifiedObservation = (value) => {
    if (!value || typeof value !== "object")
        return false;
    const observation = value;
    if (typeof observation.runtimeVerified === "boolean")
        return observation.runtimeVerified;
    return observation.status === "configuration-operational";
};
export const applyTraefikConfig = async (traefikConfig, appName, options = {}) => {
    const validation = validateTraefikConfig(traefikConfig);
    if (!validation.ok)
        throw new Error(formatConfigIssues(validation.errors));
    return await withTraefikLock({ serverId: options.serverId, resource: `file:${appName}` }, async (lock) => {
        await lock.assertOwned();
        const current = await readCurrentConfig(appName, options.serverId);
        if (options.baseContentHash) {
            const hash = current === null ? "" : createHash("sha256").update(current).digest("hex");
            if (hash !== options.baseContentHash)
                throw new Error("TRAEFIK_CONFIG_STALE");
        }
        const previous = current;
        const configPath = configFilePath(appName, options.serverId);
        const candidatePath = `${configPath}${CANDIDATE_SUFFIX}`;
        const lastGoodPath = `${configPath}${LAST_GOOD_SUFFIX}`;
        const empty = !hasMeaningfulTraefikResources(traefikConfig);
        const candidateContent = empty ? null : stringify(traefikConfig);
        if (candidateContent !== null) {
            await writeSnapshot(candidatePath, candidateContent, options.serverId);
        }
        const previousConfig = previous && parseAndValidateTraefikYaml(previous).ok
            ? parseAndValidateTraefikYaml(previous).config
            : undefined;
        let verification = null;
        let runtimeVerified = false;
        try {
            await lock.assertOwned();
            await writeAppTraefikConfigFile(traefikConfig, appName, options.serverId);
            if (options.verify) {
                const observed = await options.verify();
                runtimeVerified = isRuntimeVerifiedObservation(observed);
                if (observed && typeof observed === "object" && "runtimeVerified" in observed) {
                    verification = observed;
                }
                else {
                    verification = {
                        status: runtimeVerified ? "configuration-operational" : "runtime-verification-unavailable",
                        runtimeAvailable: runtimeVerified,
                        runtimeVerified,
                        fileApplied: true,
                        issues: runtimeVerified ? [] : ["RUNTIME_VERIFICATION_UNAVAILABLE"],
                        appName,
                        checkedAt: new Date().toISOString(),
                    };
                }
            }
            else if (empty) {
                verification = await verifyTraefikConfigRemoved(appName, options.serverId);
                runtimeVerified = verification.runtimeVerified;
            }
            else {
                await lock.assertOwned();
                verification = await verifyAppliedTraefikConfig(appName, traefikConfig, options.serverId, {
                    previous: previousConfig,
                });
                runtimeVerified = verification.runtimeVerified;
            }
            await lock.assertOwned();
            if (options.requireRuntime && !runtimeVerified)
                throw new Error("RUNTIME_VERIFICATION_UNAVAILABLE");
            // A written file is not proof of runtime acceptance. Preserve the
            // previous last-known-good snapshot until verification succeeded.
            if (runtimeVerified) {
                if (candidateContent !== null) {
                    await writeSnapshot(lastGoodPath, candidateContent, options.serverId);
                }
                else {
                    await removeSnapshot(lastGoodPath, options.serverId);
                }
            }
            await removeSnapshot(candidatePath, options.serverId);
            return { applied: true, verification, lastKnownGoodUpdated: runtimeVerified };
        }
        catch (error) {
            // If the distributed lease was lost, another process may already
            // own this resource. Never rollback or delete its candidate.
            let owned = true;
            try {
                await lock.assertOwned();
            }
            catch {
                owned = false;
            }
            if (!owned)
                throw new Error("TRAEFIK_LOCK_LOST");
            try {
                await restoreConfig(appName, previous, options.serverId);
            }
            catch (rollbackError) {
                const original = error instanceof Error ? error.message : String(error);
                const rollback = rollbackError instanceof Error ? rollbackError.message : String(rollbackError);
                await removeSnapshot(candidatePath, options.serverId);
                throw new Error(`ROLLBACK_FAILED: ${rollback} (original: ${original})`);
            }
            await removeSnapshot(candidatePath, options.serverId);
            throw error;
        }
    });
};
/** Confirm a config file was actually removed during reconciliation. */
export const verifyTraefikConfigRemoved = async (appName, serverId) => {
    if ((await readCurrentConfig(appName, serverId)) !== null)
        throw new Error("CONFIGURATION_NOT_REMOVED");
    const checkedAt = new Date().toISOString();
    const { getTraefikRuntimeOverview } = await import("../../services/traefik-runtime.js");
    const overview = await getTraefikRuntimeOverview(serverId).catch(() => null);
    if (!overview || overview.status !== "running" || !overview.runtimeAvailable) {
        return {
            status: "runtime-verification-unavailable",
            runtimeAvailable: false,
            runtimeVerified: false,
            fileApplied: true,
            issues: ["RUNTIME_VERIFICATION_UNAVAILABLE"],
            appName,
            checkedAt,
        };
    }
    const prefix = `${appName}-router-`;
    const stillActive = overview.routers.filter((router) => {
        const name = router.name.replace(/@[a-z0-9_-]+$/i, "");
        return name.startsWith(prefix) && router.status !== "disabled";
    });
    if (stillActive.length)
        throw new Error("ROUTER_REMOVAL_NOT_APPLIED");
    return {
        status: "configuration-operational",
        runtimeAvailable: true,
        runtimeVerified: true,
        fileApplied: true,
        issues: [],
        appName,
        checkedAt,
    };
};
// Unqualified references in dynamic files resolve in the file provider.
const normalizeRuntimeName = (name) => (name ?? "").replace(/@file$/, "");
/** Pure structural/runtime comparator used by the runtime verifier and tests. */
export function checkTraefikRuntimeState(params) {
    const issues = [];
    const routersByName = new Map(params.routers.map((router) => [normalizeRuntimeName(router.name), router]));
    const servicesByName = new Map(params.services.map((service) => [normalizeRuntimeName(service.name), service]));
    const middlewares = new Map(params.middlewares?.map((m) => [normalizeRuntimeName(m.name), m]));
    const checkMiddleware = (name) => {
        const item = middlewares.get(normalizeRuntimeName(name));
        if (!item)
            issues.push(`MIDDLEWARE_NOT_LOADED:${name}`);
        else if (item.status === "disabled")
            issues.push(`MIDDLEWARE_DISABLED:${name}`);
    };
    for (const name of Object.keys(params.expected.http?.middlewares ?? {}))
        checkMiddleware(name);
    const activeEntryPoints = params.entryPoints ? new Set(params.entryPoints) : null;
    const expectedRouters = params.expected.http?.routers ?? {};
    const expectedServices = params.expected.http?.services ?? {};
    for (const [name, router] of Object.entries(expectedRouters)) {
        for (const entryPoint of router.entryPoints ?? []) {
            if (activeEntryPoints && !activeEntryPoints.has(entryPoint))
                issues.push(`ENTRYPOINT_NOT_ACTIVE:${entryPoint}`);
        }
        const runtime = routersByName.get(name);
        if (!runtime) {
            issues.push(`ROUTER_NOT_FOUND:${name}`);
            continue;
        }
        if (runtime.rule !== undefined && runtime.rule !== router.rule)
            issues.push(`ROUTER_RULE_MISMATCH:${name}`);
        if (runtime.status === "disabled")
            issues.push(`ROUTER_DISABLED:${name}`);
        if (runtime.status === "unknown")
            issues.push(`ROUTER_NOT_READY:${name}`);
        if (runtime.error)
            issues.push(`ROUTER_RUNTIME_ERROR:${name}`);
        if (router.service && normalizeRuntimeName(runtime.service) !== normalizeRuntimeName(router.service)) {
            issues.push(`ROUTER_WRONG_SERVICE:${name}`);
        }
        if (router.service && !servicesByName.has(normalizeRuntimeName(router.service))) {
            issues.push(`SERVICE_NOT_FOUND:${router.service}`);
        }
        for (const entryPoint of router.entryPoints ?? []) {
            if (!runtime.entryPoints?.includes(entryPoint)) {
                issues.push(`ROUTER_ENTRYPOINT_MISMATCH:${name}:${entryPoint}`);
            }
        }
        const attached = (runtime.middlewares ?? []).map(normalizeRuntimeName);
        for (const middleware of router.middlewares ?? []) {
            const expectedName = normalizeRuntimeName(middleware);
            if (params.middlewares || expectedName === "redirect-to-https")
                checkMiddleware(middleware);
            if (!attached.includes(expectedName)) {
                issues.push(`MIDDLEWARE_NOT_ATTACHED:${name}:${middleware}`);
            }
        }
        const previous = params.previous?.http?.routers?.[name];
        for (const middleware of previous?.middlewares ?? []) {
            const ref = normalizeRuntimeName(middleware);
            if (attached.includes(ref) && !router.middlewares?.some(m => normalizeRuntimeName(m) === ref))
                issues.push(`REMOVED_MIDDLEWARE_STILL_ACTIVE:${name}:${ref}`);
        }
        if (router.tls !== undefined && !runtime.tls)
            issues.push(`TLS_NOT_ACTIVE:${name}`);
        if (runtime.certResolver !== undefined && (router.tls?.certResolver ?? null) !== runtime.certResolver)
            issues.push(`TLS_RESOLVER_MISMATCH:${name}`);
    }
    for (const name of Object.keys(expectedServices)) {
        if (!servicesByName.has(name))
            issues.push(`SERVICE_NOT_FOUND:${name}`);
        else if (servicesByName.get(name)?.status === "disabled")
            issues.push(`SERVICE_DISABLED:${name}`);
    }
    const previousRouters = params.previous?.http?.routers ?? {};
    for (const name of Object.keys(previousRouters)) {
        if (name in expectedRouters)
            continue;
        const runtime = routersByName.get(name);
        if (runtime && runtime.status !== "disabled")
            issues.push(`REMOVED_ROUTER_STILL_ACTIVE:${name}`);
    }
    return issues;
}
export const convergenceMs = (value = process.env.AETHER_MAILER_TRAEFIK_CONVERGE_MS) => {
    const raw = value?.trim();
    if (!raw || !/^\d+(\.\d+)?$/.test(raw) || !Number.isFinite(Number(raw)))
        return 5000;
    return Math.min(15_000, Number(raw));
};
/**
 * Verify the applied file, then observe the real Traefik runtime when its API
 * is reachable. A written file is never reported as runtime-verified. When the
 * API is unreachable the result explicitly says runtime-verification-unavailable.
 */
export const verifyAppliedTraefikConfig = async (appName, expected, serverId, options = {}) => {
    const applied = await readCurrentConfig(appName, serverId);
    if (applied === null)
        throw new Error("CONFIGURATION_NOT_APPLIED");
    const validation = parseAndValidateTraefikYaml(applied);
    if (!validation.ok)
        throw new Error(formatConfigIssues(validation.errors));
    if (stringify(validation.config) !== stringify(expected))
        throw new Error("CONFIGURATION_NOT_APPLIED");
    const { getTraefikRuntimeOverview } = await import("../../services/traefik-runtime.js");
    const windowMs = options.convergenceMs === undefined ? convergenceMs() : convergenceMs(String(options.convergenceMs));
    const deadline = Date.now() + windowMs;
    let lastIssues = [];
    let runtimeAvailable = false;
    for (;;) {
        const read = getTraefikRuntimeOverview(serverId, true).catch(() => null);
        let timer;
        // Explicit zero means a single observation, never skip verification.
        const overview = await Promise.race([
            read,
            new Promise((resolve) => {
                timer = setTimeout(() => resolve(undefined), windowMs ? Math.max(0, deadline - Date.now()) : 5000);
            }),
        ]).finally(() => clearTimeout(timer));
        if (overview === undefined && runtimeAvailable)
            break;
        if (!overview || overview.status !== "running" || !overview.runtimeAvailable) {
            runtimeAvailable = false;
            lastIssues = ["RUNTIME_VERIFICATION_UNAVAILABLE"];
        }
        else {
            runtimeAvailable = true;
            lastIssues = checkTraefikRuntimeState({
                expected,
                previous: options.previous,
                routers: overview.routers,
                services: overview.services,
                middlewares: overview.middlewares,
                entryPoints: overview.entryPoints.length
                    ? overview.entryPoints.map((entryPoint) => entryPoint.name)
                    : undefined,
            });
            if (!lastIssues.length)
                break;
        }
        const remaining = deadline - Date.now();
        if (remaining <= 0)
            break;
        await new Promise((resolve) => setTimeout(resolve, Math.min(250, remaining)));
        if (Date.now() >= deadline)
            break;
    }
    if (runtimeAvailable && lastIssues.length) {
        const rejected = lastIssues.some(issue => /^(ENTRYPOINT_NOT_ACTIVE|ROUTER_DISABLED|ROUTER_RUNTIME_ERROR|MIDDLEWARE_DISABLED|SERVICE_DISABLED):/.test(issue));
        const notLoaded = lastIssues.every(issue => /^(ROUTER_NOT_FOUND|SERVICE_NOT_FOUND|MIDDLEWARE_NOT_LOADED):/.test(issue));
        const reason = rejected ? "TRAEFIK_REJECTED" : notLoaded
            ? "TRAEFIK_CONVERGENCE_TIMEOUT:NOT_LOADED" : "TRAEFIK_CONVERGENCE_TIMEOUT:CONVERGING";
        throw new Error(`${reason}: ${lastIssues.join("; ")}`);
    }
    return {
        status: runtimeAvailable ? "configuration-operational" : "runtime-verification-unavailable",
        runtimeAvailable,
        runtimeVerified: runtimeAvailable && lastIssues.length === 0,
        fileApplied: true,
        issues: lastIssues,
        appName,
        checkedAt: new Date().toISOString(),
    };
};
/** Remove abandoned candidate snapshots that are not part of active configs. */
export const cleanupCandidateConfigs = async (appName, serverId) => {
    const configPath = configFilePath(appName, serverId);
    await removeSnapshot(`${configPath}${CANDIDATE_SUFFIX}`, serverId);
};
/**
 * Public app-config writer. All callers get validate → atomic apply → read-back
 * → rollback, so a silently ignored dynamic file never becomes "active".
 */
export const writeAppTraefikConfig = async (traefikConfig, appName, serverId) => {
    await applyTraefikConfig(traefikConfig, appName, { serverId });
};
/** Validated, observed writers for named non-app dynamic config files. */
export const writeTraefikConfig = async (traefikConfig, appName) => {
    await applyTraefikConfig(traefikConfig, appName);
};
export const writeTraefikConfigRemote = async (traefikConfig, appName, serverId) => {
    await applyTraefikConfig(traefikConfig, appName, { serverId });
};
export const restoreLastGoodTraefikConfig = async (appName, serverId) => {
    const snapshot = `${configFilePath(appName, serverId)}${LAST_GOOD_SUFFIX}`;
    const content = serverId
        ? await readRemotePath(serverId, snapshot)
        : fs.existsSync(snapshot)
            ? fs.readFileSync(snapshot, "utf8")
            : null;
    if (!content)
        throw new Error("LAST_GOOD_CONFIG_UNAVAILABLE");
    const validation = parseAndValidateTraefikYaml(content);
    if (!validation.ok)
        throw new Error(formatConfigIssues(validation.errors));
    await withTraefikLock({ serverId, resource: `file:${appName}` }, async (lock) => {
        await lock.assertOwned();
        await restoreConfig(appName, content, serverId);
        const restored = await readCurrentConfig(appName, serverId);
        if (restored === null || stringify(parseAndValidateTraefikYaml(restored).config) !== stringify(validation.config)) {
            throw new Error("ROLLBACK_FAILED");
        }
    });
};
export const createServiceConfig = (appName, domain) => ({
    loadBalancer: {
        servers: [{ url: `http://${appName}:${domain.port || 80}` }],
        passHostHeader: true,
    },
});
