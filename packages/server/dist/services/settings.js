import { readdirSync } from "node:fs";
import { join } from "node:path";
import { execAsync, execAsyncRemote, } from "../utils/process/execAsync.js";
import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { compose } from "../db/schema/index.js";
import { initializeStandaloneTraefik, initializeTraefikService, } from "../setup/traefik-setup.js";
import { getAetherMailerImageTag, AETHER_MAILER_IMAGE, toReleaseTag } from "./update.js";
// The update detection/status model lives in `./update`; re-exported here so the
// historical import path keeps working for the API, SDK and desktop clients.
export { checkReleaseAssets, computeUpdateStatus, DEFAULT_UPDATE_DATA, getAetherMailerImageTag, getUpdateData, getUpdateStatus, invalidateUpdateCache, isUpdateInstallable, AETHER_MAILER_GITHUB_REPOSITORY, AETHER_MAILER_IMAGE, normalizeVersion, REQUIRED_RELEASE_ASSETS, toReleaseTag, UPDATE_INSTALLABLE_STATUS, UPDATE_PENDING_STATUSES, updateAetherMailerServices, } from "./update.js";
export const readDirectory = async (dirPath, serverId) => {
    if (serverId) {
        const { stdout } = await execAsyncRemote(serverId, `
process_items() {
    local parent_dir="$1"
    local __resultvar=$2

    local items_json=""
    local first=true
    for item in "$parent_dir"/*; do
        [ -e "$item" ] || continue
        process_item "$item" item_json
        if [ "$first" = true ]; then
            first=false
            items_json="$item_json"
        else
            items_json="$items_json,$item_json"
        fi
    done

    eval $__resultvar="'[$items_json]'"
}

process_item() {
    local item_path="$1"
    local __resultvar=$2

    local item_name=$(basename "$item_path")
    local escaped_name=$(echo "$item_name" | sed 's/"/\\"/g')
    local escaped_path=$(echo "$item_path" | sed 's/"/\\"/g')

    if [ -d "$item_path" ]; then
        # Is directory
        process_items "$item_path" children_json
        local json='{"id":"'"$escaped_path"'","name":"'"$escaped_name"'","type":"directory","children":'"$children_json"'}'
    else
        # Is file
        local json='{"id":"'"$escaped_path"'","name":"'"$escaped_name"'","type":"file"}'
    fi

    eval $__resultvar="'$json'"
}

root_dir=${dirPath}

process_items "$root_dir" json_output

echo "$json_output"
			`);
        const result = JSON.parse(stdout);
        return result;
    }
    const stack = [dirPath];
    const result = [];
    const parentMap = {};
    while (stack.length > 0) {
        const currentPath = stack.pop();
        if (!currentPath)
            continue;
        const items = readdirSync(currentPath, { withFileTypes: true });
        const currentDirectoryResult = [];
        for (const item of items) {
            const fullPath = join(currentPath, item.name);
            if (item.isDirectory()) {
                stack.push(fullPath);
                const directoryItem = {
                    id: fullPath,
                    name: item.name,
                    type: "directory",
                    children: [],
                };
                currentDirectoryResult.push(directoryItem);
                parentMap[fullPath] = directoryItem.children;
            }
            else {
                const fileItem = {
                    id: fullPath,
                    name: item.name,
                    type: "file",
                };
                currentDirectoryResult.push(fileItem);
            }
        }
        if (parentMap[currentPath]) {
            parentMap[currentPath].push(...currentDirectoryResult);
        }
        else {
            result.push(...currentDirectoryResult);
        }
    }
    return result;
};
export const getDockerResourceType = async (resourceName, serverId) => {
    try {
        let result = "";
        const command = `
RESOURCE_NAME="${resourceName}"
if docker service inspect "$RESOURCE_NAME" >/dev/null 2>&1; then
	echo "service"
elif docker inspect "$RESOURCE_NAME" >/dev/null 2>&1; then
	echo "standalone"
else
	echo "unknown"
fi`;
        if (serverId) {
            const { stdout } = await execAsyncRemote(serverId, command);
            result = stdout.trim();
        }
        else {
            const { stdout } = await execAsync(command);
            result = stdout.trim();
        }
        if (result === "service") {
            return "service";
        }
        if (result === "standalone") {
            return "standalone";
        }
        return "unknown";
    }
    catch (error) {
        console.error(error);
        return "unknown";
    }
};
export const reloadDockerResource = async (resourceName, serverId, version) => {
    const resourceType = await getDockerResourceType(resourceName, serverId);
    let command = "";
    if (resourceType === "service") {
        if (resourceName === "aether-mailer") {
            const currentImageTag = getAetherMailerImageTag();
            // `canary` and `feature` installations stay on their channel, every
            // other one moves to the released version when one is given.
            const imageTag = currentImageTag === "canary" || currentImageTag === "feature"
                ? currentImageTag
                : toReleaseTag(version || currentImageTag);
            command = `docker service update --force --image ${AETHER_MAILER_IMAGE}:${imageTag} ${resourceName}`;
        }
        else {
            command = `docker service update --force ${resourceName}`;
        }
    }
    else if (resourceType === "standalone") {
        command = `docker restart ${resourceName}`;
    }
    else {
        throw new Error("Resource type not found");
    }
    if (serverId) {
        await execAsyncRemote(serverId, command);
    }
    else {
        await execAsync(command);
    }
};
export const readEnvironmentVariables = async (resourceName, serverId) => {
    const resourceType = await getDockerResourceType(resourceName, serverId);
    let command = "";
    if (resourceType === "service") {
        command = `docker service inspect ${resourceName} --format '{{json .Spec.TaskTemplate.ContainerSpec.Env}}'`;
    }
    else if (resourceType === "standalone") {
        command = `docker container inspect ${resourceName} --format '{{json .Config.Env}}'`;
    }
    let result = "";
    if (serverId) {
        const { stdout } = await execAsyncRemote(serverId, command);
        result = stdout.trim();
    }
    else {
        const { stdout } = await execAsync(command);
        result = stdout.trim();
    }
    if (result === "null") {
        return "";
    }
    return JSON.parse(result)?.join("\n");
};
export const readPorts = async (resourceName, serverId) => {
    const resourceType = await getDockerResourceType(resourceName, serverId);
    let command = "";
    if (resourceType === "service") {
        command = `docker service inspect ${resourceName} --format '{{json .Spec.EndpointSpec.Ports}}'`;
    }
    else if (resourceType === "standalone") {
        command = `docker container inspect ${resourceName} --format '{{json .NetworkSettings.Ports}}'`;
    }
    else {
        throw new Error("Resource type not found");
    }
    let result = "";
    if (serverId) {
        const { stdout } = await execAsyncRemote(serverId, command);
        result = stdout.trim();
    }
    else {
        const { stdout } = await execAsync(command);
        result = stdout.trim();
    }
    if (result === "null") {
        return [];
    }
    const parsedResult = JSON.parse(result);
    if (resourceType === "service") {
        return parsedResult
            .map((port) => ({
            targetPort: port.TargetPort,
            publishedPort: port.PublishedPort,
            protocol: port.Protocol,
        }))
            .filter((port) => port.targetPort !== 80 && port.targetPort !== 443);
    }
    const ports = [];
    const seenPorts = new Set();
    for (const key in parsedResult) {
        if (Object.hasOwn(parsedResult, key)) {
            const containerPortMappings = parsedResult[key];
            const protocol = key.split("/")[1];
            const targetPort = Number.parseInt(key.split("/")[0] ?? "0", 10);
            // Take only the first mapping to avoid duplicates (IPv4 and IPv6)
            const firstMapping = containerPortMappings[0];
            if (firstMapping) {
                const publishedPort = Number.parseInt(firstMapping.HostPort, 10);
                const portKey = `${targetPort}-${publishedPort}-${protocol}`;
                if (!seenPorts.has(portKey)) {
                    seenPorts.add(portKey);
                    ports.push({
                        targetPort: targetPort,
                        publishedPort: publishedPort,
                        protocol: protocol,
                    });
                }
            }
        }
    }
    return ports.filter((port) => port.targetPort !== 80 && port.targetPort !== 443);
};
export const checkPortInUse = async (port, serverId) => {
    try {
        // Check if port is in use by a Docker container
        const dockerCommand = `docker ps -a --format '{{.Names}}' | grep -v '^aether-mailer-traefik$' | while read name; do docker port "$name" 2>/dev/null | grep -q ':${port}' && echo "$name" && break; done || true`;
        const { stdout: dockerOut } = serverId
            ? await execAsyncRemote(serverId, dockerCommand)
            : await execAsync(dockerCommand);
        const container = dockerOut.trim();
        if (container) {
            return {
                isInUse: true,
                conflictingContainer: `container "${container}"`,
            };
        }
        // Check if port is in use by a host-level service (non-Docker)
        // Aether Mailer runs inside a container, so we spawn an ephemeral container
        // with --net=host to share the host's network stack and use nc -z to
        // check if something is listening on the port
        const hostCommand = `docker run --rm --net=host busybox sh -c 'nc -z 0.0.0.0 ${port} 2>/dev/null && echo in_use || echo free'`;
        const { stdout: hostOut } = serverId
            ? await execAsyncRemote(serverId, hostCommand)
            : await execAsync(hostCommand);
        if (hostOut.includes("in_use")) {
            return {
                isInUse: true,
                conflictingContainer: "a host-level service",
            };
        }
        return { isInUse: false };
    }
    catch (error) {
        console.error("Error checking port availability:", error);
        return { isInUse: false };
    }
};
export const writeTraefikSetup = async (input) => {
    const resourceType = await getDockerResourceType("aether-mailer-traefik", input.serverId);
    if (resourceType === "service") {
        await initializeTraefikService({
            env: input.env,
            additionalPorts: input.additionalPorts,
            serverId: input.serverId,
        });
        await reconnectServicesToTraefik(input.serverId);
    }
    else if (resourceType === "standalone") {
        await initializeStandaloneTraefik({
            env: input.env,
            additionalPorts: input.additionalPorts,
            serverId: input.serverId,
        });
        await reconnectServicesToTraefik(input.serverId);
    }
    else {
        throw new Error("Traefik resource type not found");
    }
};
export const reconnectServicesToTraefik = async (serverId) => {
    const composeResult = await db.query.compose.findMany({
        where: and(...(serverId ? [eq(compose.serverId, serverId)] : []), eq(compose.isolatedDeployment, true)),
    });
    if (composeResult.length === 0) {
        return;
    }
    let commands = "";
    for (const compose of composeResult) {
        commands += `docker network connect ${compose.appName} $(docker ps --filter "name=aether-mailer-traefik" -q) >/dev/null 2>&1\n`;
    }
    if (serverId) {
        await execAsyncRemote(serverId, commands);
    }
    else {
        await execAsync(commands);
    }
};
