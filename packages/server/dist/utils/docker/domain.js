import { routerTls } from "../tls/strategy.js";
import fs, { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { paths } from "../../constants/index.js";
import { db } from "../../db/index.js";
import { network, patch } from "../../db/schema/index.js";
import { eq, inArray } from "drizzle-orm";
import { quote } from "shell-quote";
import { parse, stringify } from "yaml";
import { execAsyncRemote } from "../process/execAsync.js";
import { toDockerHostPath } from "./host-path.js";
import { cloneBitbucketRepository } from "../providers/bitbucket.js";
import { cloneGitRepository } from "../providers/git.js";
import { cloneGiteaRepository } from "../providers/gitea.js";
import { cloneGithubRepository } from "../providers/github.js";
import { cloneGitlabRepository } from "../providers/gitlab.js";
import { getCreateComposeFileCommand } from "../providers/raw.js";
import { randomizeDeployableSpecificationFile } from "./collision.js";
import { randomizeSpecificationFile } from "./compose.js";
import { encodeBase64 } from "./utils.js";
import { GATEWAY_ERRORS_MIDDLEWARE_NAME } from "../traefik/gateway-errors.js";
export const cloneCompose = async (compose) => {
    let command = "set -e;";
    const entity = {
        ...compose,
        type: "compose",
    };
    if (compose.sourceType === "github") {
        command += await cloneGithubRepository(entity);
    }
    else if (compose.sourceType === "gitlab") {
        command += await cloneGitlabRepository(entity);
    }
    else if (compose.sourceType === "bitbucket") {
        command += await cloneBitbucketRepository(entity);
    }
    else if (compose.sourceType === "git") {
        command += await cloneGitRepository(entity);
    }
    else if (compose.sourceType === "gitea") {
        command += await cloneGiteaRepository(entity);
    }
    else if (compose.sourceType === "raw") {
        command += getCreateComposeFileCommand(compose);
    }
    return command;
};
export const getComposePath = (compose) => {
    const { COMPOSE_PATH } = paths(!!compose.serverId);
    const { appName, sourceType, composePath } = compose;
    let path = "";
    if (sourceType === "raw") {
        path = "docker-compose.yml";
    }
    else {
        path = composePath;
    }
    return join(COMPOSE_PATH, appName, "code", path);
};
export const loadDockerCompose = async (compose) => {
    const path = getComposePath(compose);
    if (existsSync(path)) {
        const yamlStr = readFileSync(path, "utf8");
        const parsedConfig = parse(yamlStr, {
            maxAliasCount: 10000,
        });
        return parsedConfig;
    }
    return null;
};
export const loadDockerComposeRemote = async (compose) => {
    const path = getComposePath(compose);
    try {
        if (!compose.serverId) {
            return null;
        }
        const { stdout, stderr } = await execAsyncRemote(compose.serverId, `cat ${quote([path])}`);
        if (stderr) {
            return null;
        }
        if (!stdout)
            return null;
        const parsedConfig = parse(stdout, {
            maxAliasCount: 10000,
        });
        return parsedConfig;
    }
    catch {
        return null;
    }
};
export const readComposeFile = async (compose) => {
    const path = getComposePath(compose);
    if (existsSync(path)) {
        const yamlStr = readFileSync(path, "utf8");
        return yamlStr;
    }
    return null;
};
export const writeDomainsToCompose = async (compose, domains) => {
    try {
        const composeConverted = await addDomainToCompose(compose, domains);
        const path = getComposePath(compose);
        if (!composeConverted) {
            return `
echo "❌ Error: Compose file not found on the deployment server. Deploy the source first, or run 'Setup Server' on this target.";
exit 1;
			`;
        }
        await remapLocalBindMountsToHostPaths(composeConverted, compose);
        const composeString = stringify(composeConverted, { lineWidth: 1000 });
        const encodedContent = encodeBase64(composeString);
        return `echo "${encodedContent}" | base64 -d > "${path}";`;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error ?? "");
        // The error message embeds user-controlled fields (e.g. serviceName) and is
        // executed as part of the compose build shell script, so it must be escaped.
        return `echo ${quote([`❌ Has occurred an error: ${message}`])};
exit 1;
		`;
    }
};
/**
 * Rewrite local bind-mount sources to the path the Docker daemon resolves.
 *
 * The daemon resolves bind sources on its own host, not in this container: when
 * the configuration tree is bind-mounted at the same path (regular install)
 * the paths agree and nothing changes, but when it lives in a Docker volume
 * (development stack) the daemon would otherwise receive a path that does not
 * exist on the host and answer by creating an empty directory there — the
 * container then fails to start with a "not a directory" mount error and the
 * deployment flips to error immediately. See `toDockerHostPath`.
 *
 * Only the file written for the deploy is rewritten, never the stored compose
 * source, and remote servers are skipped: their files are written over SSH on
 * the remote itself, so the remote daemon already resolves those paths.
 */
export const remapLocalBindMountsToHostPaths = async (spec, compose) => {
    if (compose.serverId) {
        return;
    }
    const { COMPOSE_PATH } = paths(false);
    const projectDir = join(COMPOSE_PATH, compose.appName, "code");
    const composeDir = compose.sourceType === "raw" || !compose.composePath
        ? projectDir
        : join(projectDir, dirname(compose.composePath));
    for (const service of Object.values(spec.services ?? {})) {
        if (!service?.volumes || !Array.isArray(service.volumes)) {
            continue;
        }
        for (let i = 0; i < service.volumes.length; i++) {
            const entry = service.volumes[i];
            if (typeof entry === "string") {
                service.volumes[i] = await remapShortVolumeSource(entry, composeDir);
            }
            else if (entry && typeof entry === "object") {
                if (entry.type === "bind" && typeof entry.source === "string") {
                    entry.source = await remapBindSource(entry.source, composeDir);
                }
            }
        }
    }
};
// In short syntax a bare name addresses a named volume: only sources starting
// with "." or "/" reach the host filesystem (compose-spec § volumes).
const remapShortVolumeSource = async (entry, composeDir) => {
    const separatorIndex = entry.indexOf(":");
    if (separatorIndex <= 0) {
        return entry;
    }
    const source = entry.slice(0, separatorIndex);
    if (!source.startsWith(".") && !source.startsWith("/")) {
        return entry;
    }
    const mapped = await remapBindSource(source, composeDir);
    return mapped === source ? entry : `${mapped}${entry.slice(separatorIndex)}`;
};
const remapBindSource = async (source, composeDir) => {
    if (!source || source.startsWith("~")) {
        return source;
    }
    const resolved = source.startsWith("/")
        ? source
        : resolve(composeDir, source);
    const { BASE_PATH } = paths(false);
    if (resolved !== BASE_PATH && !resolved.startsWith(`${BASE_PATH}/`)) {
        return source;
    }
    return toDockerHostPath(resolved, null);
};
export const applyComposeFilePatch = async (compose) => {
    if (compose.sourceType === "raw") {
        return null;
    }
    const composePatches = await db.query.patch.findMany({
        where: eq(patch.composeId, compose.composeId),
    });
    const composeFilePatch = composePatches.find((p) => p.enabled &&
        p.type !== "delete" &&
        join(p.filePath) === join(compose.composePath));
    if (!composeFilePatch?.content) {
        return null;
    }
    try {
        const parsed = parse(composeFilePatch.content, {
            maxAliasCount: 10000,
        });
        return parsed ?? null;
    }
    catch {
        return null;
    }
};
const removeDomainLabels = (labels, appName, uniqueConfigKey) => {
    const prefixes = [
        `traefik.http.routers.${appName}-${uniqueConfigKey}-`,
        `traefik.http.services.${appName}-${uniqueConfigKey}-`,
        `traefik.http.middlewares.stripprefix-${appName}-${uniqueConfigKey}.`,
        `traefik.http.middlewares.addprefix-${appName}-${uniqueConfigKey}.`,
    ];
    const belongsToDomain = (label) => prefixes.some((prefix) => label.startsWith(prefix));
    if (Array.isArray(labels)) {
        return labels.filter((label) => !belongsToDomain(label));
    }
    if (labels) {
        return Object.fromEntries(Object.entries(labels).filter(([label]) => !belongsToDomain(label)));
    }
    return labels;
};
export const addDomainToCompose = async (compose, domains) => {
    const { appName } = compose;
    let result;
    if (compose.sourceType === "raw") {
        result = parse(compose.composeFile, {
            maxAliasCount: 10000,
        });
    }
    else if (compose.serverId) {
        result = await loadDockerComposeRemote(compose);
    }
    else {
        result = await loadDockerCompose(compose);
    }
    if (!result) {
        return null;
    }
    result = (await applyComposeFilePatch(compose)) ?? result;
    if (compose.isolatedDeployment) {
        const randomized = randomizeDeployableSpecificationFile(result, compose.isolatedDeploymentsVolume, compose.suffix || compose.appName);
        result = randomized;
    }
    else if (compose.randomize) {
        const randomized = randomizeSpecificationFile(result, compose.suffix);
        result = randomized;
    }
    for (const domain of domains) {
        for (const service of Object.values(result.services ?? {})) {
            if (compose.composeType === "docker-compose") {
                service.labels = removeDomainLabels(service.labels, appName, domain.uniqueConfigKey);
            }
            else if (service.deploy) {
                service.deploy.labels = removeDomainLabels(service.deploy.labels, appName, domain.uniqueConfigKey);
            }
        }
    }
    for (const domain of domains.filter((d) => d.enabled)) {
        const { serviceName, https } = domain;
        if (!serviceName) {
            throw new Error(`Domain "${domain.host}" is missing a service name`);
        }
        if (!result?.services?.[serviceName]) {
            throw new Error(`Domain "${domain.host}" is attached to service "${serviceName}" which does not exist in the compose`);
        }
        const httpLabels = createDomainLabels(appName, domain, domain.customEntrypoint || "web");
        if (!domain.customEntrypoint && https) {
            const httpsLabels = createDomainLabels(appName, domain, "websecure");
            httpLabels.push(...httpsLabels);
        }
        let labels = [];
        if (compose.composeType === "docker-compose") {
            if (!result.services[serviceName].labels) {
                result.services[serviceName].labels = [];
            }
            labels = result.services[serviceName].labels;
        }
        else {
            // Stack Case
            if (!result.services[serviceName].deploy) {
                result.services[serviceName].deploy = {};
            }
            if (!result.services[serviceName].deploy.labels) {
                result.services[serviceName].deploy.labels = [];
            }
            labels = result.services[serviceName].deploy.labels;
        }
        const networkLabel = compose.composeType === "docker-compose"
            ? "traefik.docker.network"
            : "traefik.swarm.network";
        const networkName = compose.isolatedDeployment
            ? compose.suffix || compose.appName
            : "aether-mailer-network";
        if (Array.isArray(labels)) {
            if (!labels.includes("traefik.enable=true")) {
                labels.unshift("traefik.enable=true");
            }
            labels.unshift(...httpLabels);
            const networkLabelEntry = `${networkLabel}=${networkName}`;
            if (!labels.includes(networkLabelEntry)) {
                labels.unshift(networkLabelEntry);
            }
        }
        else if (labels) {
            labels["traefik.enable"] = "true";
            labels[networkLabel] = networkName;
            for (const label of httpLabels) {
                const separatorIndex = label.indexOf("=");
                labels[label.slice(0, separatorIndex)] = label.slice(separatorIndex + 1);
            }
        }
        if (!compose.isolatedDeployment) {
            // Add the aether-mailer-network to the service
            result.services[serviceName].networks = addAetherMailerNetworkToService(result.services[serviceName].networks);
        }
    }
    const injectedNetworkNames = await applyServiceNetworks(result, compose);
    if (!compose.isolatedDeployment) {
        declareUsedNetworksInRoot(result, injectedNetworkNames);
    }
    return result;
};
export const applyServiceNetworks = async (result, compose) => {
    const injectedNetworkNames = new Set();
    const serviceNetworks = compose.serviceNetworks ?? [];
    if (serviceNetworks.length === 0)
        return injectedNetworkNames;
    const allNetworkIds = [
        ...new Set(serviceNetworks.flatMap((s) => s.networkIds)),
    ];
    const networks = allNetworkIds.length > 0
        ? await db.query.network.findMany({
            where: inArray(network.networkId, allNetworkIds),
        })
        : [];
    for (const config of serviceNetworks) {
        const service = result.services?.[config.serviceName];
        if (!service)
            continue;
        for (const networkId of config.networkIds) {
            const match = networks.find((n) => n.networkId === networkId);
            if (!match)
                continue;
            service.networks = addAetherMailerNetworkToService(service.networks, match.name);
            injectedNetworkNames.add(match.name);
        }
        if (config.detachAetherMailerNetwork) {
            removeNetworkFromService(service, "aether-mailer-network");
            removeNetworkFromService(service, "default");
            removeAetherMailerNetworkLabel(service);
        }
    }
    return injectedNetworkNames;
};
export const declareUsedNetworksInRoot = (result, injectedNetworkNames) => {
    const isUsed = (name) => Object.values(result.services ?? {}).some((service) => {
        const nets = service?.networks;
        if (Array.isArray(nets))
            return nets.includes(name);
        if (nets && typeof nets === "object")
            return name in nets;
        return false;
    });
    if (isUsed("aether-mailer-network")) {
        result.networks = addAetherMailerNetworkToRoot(result.networks);
    }
    for (const name of injectedNetworkNames) {
        if (isUsed(name)) {
            result.networks = addAetherMailerNetworkToRoot(result.networks, name);
        }
    }
};
export const writeComposeFile = async (compose, composeSpec) => {
    const path = getComposePath(compose);
    try {
        const composeFile = stringify(composeSpec, {
            lineWidth: 1000,
        });
        fs.writeFileSync(path, composeFile, "utf8");
    }
    catch (e) {
        console.error("Error saving the YAML config file:", e);
    }
};
export const createDomainLabels = (appName, domain, entrypoint) => {
    const { host, port, customEntrypoint, https, uniqueConfigKey, path, stripPath, internalPath, } = domain;
    const routerName = `${appName}-${uniqueConfigKey}-${entrypoint}`;
    const labels = [
        `traefik.http.routers.${routerName}.rule=Host(\`${host}\`)${path && path !== "/" ? ` && PathPrefix(\`${path}\`)` : ""}`,
        `traefik.http.routers.${routerName}.entrypoints=${entrypoint}`,
        `traefik.http.services.${routerName}.loadbalancer.server.port=${port}`,
        `traefik.http.routers.${routerName}.service=${routerName}`,
    ];
    // Collect middlewares for this router
    const middlewares = [];
    const isRedirectRouter = entrypoint === "web" && https && !customEntrypoint;
    // Web router with HTTPS only needs redirect — all other middlewares
    // run on the websecure router where the request actually lands.
    if (isRedirectRouter) {
        middlewares.push("redirect-to-https@file");
    }
    else {
        middlewares.push(`${GATEWAY_ERRORS_MIDDLEWARE_NAME}@file`);
    }
    // Add stripPath middleware if needed
    if (stripPath && path && path !== "/") {
        const middlewareName = `stripprefix-${appName}-${uniqueConfigKey}`;
        // Define middleware on web (or custom) entrypoint so Traefik registers it
        if (entrypoint === "web" || customEntrypoint) {
            labels.push(`traefik.http.middlewares.${middlewareName}.stripprefix.prefixes=${path}`);
        }
        if (!isRedirectRouter) {
            middlewares.push(middlewareName);
        }
    }
    // Add internalPath middleware if needed
    if (internalPath && internalPath !== "/" && internalPath.startsWith("/")) {
        const middlewareName = `addprefix-${appName}-${uniqueConfigKey}`;
        // Define middleware on web (or custom) entrypoint so Traefik registers it
        if (entrypoint === "web" || customEntrypoint) {
            labels.push(`traefik.http.middlewares.${middlewareName}.addprefix.prefix=${internalPath}`);
        }
        if (!isRedirectRouter) {
            middlewares.push(middlewareName);
        }
    }
    // Add custom middlewares (skip for redirect-only router)
    if (!isRedirectRouter && domain.middlewares?.length) {
        middlewares.push(...domain.middlewares);
    }
    // Apply middlewares to router if any exist
    if (middlewares.length > 0) {
        labels.push(`traefik.http.routers.${routerName}.middlewares=${middlewares.join(",")}`);
    }
    // Add TLS configuration for websecure
    if (https && (entrypoint === "websecure" || customEntrypoint)) {
        const { certResolver } = routerTls(domain);
        labels.push(`traefik.http.routers.${routerName}.tls${certResolver ? `.certresolver=${certResolver}` : "=true"}`);
    }
    return labels;
};
export const addAetherMailerNetworkToService = (networkService, networkName = "aether-mailer-network") => {
    let networks = networkService;
    const network = networkName;
    const defaultNetwork = "default";
    if (!networks) {
        networks = [];
    }
    if (Array.isArray(networks)) {
        if (!networks.includes(network)) {
            networks.push(network);
        }
        if (!networks.includes(defaultNetwork)) {
            networks.push(defaultNetwork);
        }
    }
    else if (networks && typeof networks === "object") {
        if (!(network in networks)) {
            networks[network] = {};
        }
        if (!(defaultNetwork in networks)) {
            networks[defaultNetwork] = {};
        }
    }
    return networks;
};
export const removeNetworkFromService = (service, networkName) => {
    const networks = service.networks;
    if (Array.isArray(networks)) {
        service.networks = networks.filter((n) => n !== networkName);
    }
    else if (networks && typeof networks === "object") {
        delete networks[networkName];
    }
};
const removeAetherMailerNetworkLabel = (service) => {
    const stripped = (labels) => {
        if (Array.isArray(labels)) {
            return labels.filter((l) => l !== "traefik.docker.network=aether-mailer-network" &&
                l !== "traefik.swarm.network=aether-mailer-network");
        }
        return labels;
    };
    if (service.labels)
        service.labels = stripped(service.labels);
    if (service.deploy?.labels)
        service.deploy.labels = stripped(service.deploy.labels);
};
export const addAetherMailerNetworkToRoot = (networkRoot, networkName = "aether-mailer-network") => {
    let networks = networkRoot;
    const network = networkName;
    if (!networks) {
        networks = {};
    }
    if (networks[network] || !networks[network]) {
        networks[network] = {
            external: true,
        };
    }
    return networks;
};
