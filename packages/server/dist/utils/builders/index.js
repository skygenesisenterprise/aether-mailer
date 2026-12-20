import { resolveServiceNetworks } from "../../services/network.js";
import { findRegistryByIdWithCredentials } from "../../services/registry.js";
import { getRegistryTag, uploadImageRemoteCommand } from "../cluster/upload.js";
import { calculateResources, generateBindMounts, generateConfigContainer, generateFileMounts, generateVolumeMounts, prepareEnvironmentVariables, } from "../docker/utils.js";
import { normalizePortMappings } from "../network/ports.js";
import { getRemoteDocker } from "../servers/remote-docker.js";
import { withResolvedVaultRefs } from "../vault/index.js";
import { getDockerCommand } from "./docker-file.js";
import { getHerokuCommand } from "./heroku.js";
import { getNixpacksCommand } from "./nixpacks.js";
import { getPaketoCommand } from "./paketo.js";
import { getRailpackCommand } from "./railpack.js";
import { getStaticCommand } from "./static.js";
export const getBuildCommand = async (rawApplication) => {
    const application = await withResolvedVaultRefs(rawApplication);
    let command = "";
    if (application.sourceType !== "docker") {
        const { buildType } = application;
        switch (buildType) {
            case "nixpacks":
                command = getNixpacksCommand(application);
                break;
            case "heroku_buildpacks":
                command = getHerokuCommand(application);
                break;
            case "paketo_buildpacks":
                command = getPaketoCommand(application);
                break;
            case "static":
                command = getStaticCommand(application);
                break;
            case "dockerfile":
                command = getDockerCommand(application);
                break;
            case "railpack":
                command = getRailpackCommand(application);
                break;
        }
    }
    if (application.registry ||
        application.buildRegistry ||
        application.rollbackRegistry) {
        command += await uploadImageRemoteCommand(application);
    }
    return command;
};
export const mechanizeDockerContainer = async (rawApplication) => {
    const application = await withResolvedVaultRefs(rawApplication);
    const { appName, env, mounts, cpuLimit, memoryLimit, memoryReservation, cpuReservation, command, args, ports, } = application;
    const resources = calculateResources({
        memoryLimit,
        memoryReservation,
        cpuLimit,
        cpuReservation,
    });
    const volumesMount = generateVolumeMounts(mounts);
    const resolvedNetworks = await resolveServiceNetworks(application);
    const { HealthCheck, RestartPolicy, Placement, Labels, Mode, RollbackConfig, UpdateConfig, StopGracePeriod, EndpointSpec, Ulimits, } = generateConfigContainer(application);
    const bindsMount = generateBindMounts(mounts);
    const filesMount = generateFileMounts(appName, application);
    const envVariables = prepareEnvironmentVariables(env, application.environment.project.env, application.environment.env);
    const image = await getImageName(application);
    const authConfig = await getAuthConfig(application);
    const docker = await getRemoteDocker(application.serverId);
    const settings = {
        authconfig: authConfig,
        Name: appName,
        TaskTemplate: {
            ContainerSpec: {
                HealthCheck,
                Image: image,
                Env: envVariables,
                Mounts: [...volumesMount, ...bindsMount, ...filesMount],
                ...(StopGracePeriod !== null &&
                    StopGracePeriod !== undefined && { StopGracePeriod }),
                ...(command && {
                    Command: command.split(" "),
                }),
                ...(args &&
                    args.length > 0 && {
                    Args: args,
                }),
                ...(Ulimits && { Ulimits }),
                Labels,
            },
            Networks: resolvedNetworks,
            RestartPolicy,
            Placement,
            Resources: {
                ...resources,
            },
        },
        Mode,
        RollbackConfig,
        EndpointSpec: EndpointSpec
            ? EndpointSpec
            : {
                Ports: normalizePortMappings(ports).map((port) => ({
                    PublishMode: port.publishMode,
                    Protocol: port.protocol,
                    TargetPort: port.targetPort,
                    PublishedPort: port.publishedPort,
                })),
            },
        UpdateConfig,
    };
    try {
        const service = docker.getService(appName);
        const inspect = await service.inspect();
        await service.update({
            version: Number.parseInt(inspect.Version.Index),
            ...settings,
            TaskTemplate: {
                ...settings.TaskTemplate,
                ForceUpdate: inspect.Spec.TaskTemplate.ForceUpdate + 1,
            },
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const statusCode = error?.statusCode;
        const isExpectedMissingService = statusCode === 404 || message.includes("no such service");
        if (!isExpectedMissingService) {
            console.log(error);
        }
        if (authConfig) {
            await docker.createService(authConfig, settings);
        }
        else {
            await docker.createService(settings);
        }
    }
};
const getImageName = async (application) => {
    const { appName, sourceType, dockerImage, registry, buildRegistry } = application;
    const imageName = `${appName}:latest`;
    if (sourceType === "docker") {
        return dockerImage || "ERROR-NO-IMAGE-PROVIDED";
    }
    if (registry) {
        const r = await findRegistryByIdWithCredentials(registry.registryId);
        return getRegistryTag(r, imageName);
    }
    if (buildRegistry) {
        const r = await findRegistryByIdWithCredentials(buildRegistry.registryId);
        return getRegistryTag(r, imageName);
    }
    return imageName;
};
export const getAuthConfig = async (application) => {
    const { registry, buildRegistry, username, password, sourceType, registryUrl, } = application;
    if (sourceType === "docker") {
        if (username && password) {
            return { password, username, serveraddress: registryUrl || "" };
        }
    }
    else if (registry) {
        const r = await findRegistryByIdWithCredentials(registry.registryId);
        return {
            password: r.password ?? "",
            username: r.username ?? "",
            serveraddress: r.registryUrl,
        };
    }
    else if (buildRegistry) {
        const r = await findRegistryByIdWithCredentials(buildRegistry.registryId);
        return {
            password: r.password ?? "",
            username: r.username ?? "",
            serveraddress: r.registryUrl,
        };
    }
    return undefined;
};
