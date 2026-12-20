import { findServerById } from "../services/server.js";
import { getWebServerSettings } from "../services/web-server-settings.js";
import { getAetherMailerImageTag } from "../services/settings.js";
import { isManagedCloud } from "../services/instance-identity.js";
import { pullImage, pullRemoteImage } from "../utils/docker/utils.js";
import { execAsync, execAsyncRemote } from "../utils/process/execAsync.js";
import { getRemoteDocker } from "../utils/servers/remote-docker.js";
const getMonitoringImage = () => {
    let imageName = "aether-mailer/monitoring:latest";
    if ((getAetherMailerImageTag() !== "latest" ||
        process.env.NODE_ENV === "development") &&
        !isManagedCloud()) {
        imageName = "aether-mailer/monitoring:canary";
    }
    return imageName;
};
// Swarm tasks are aether-mailer-monitoring.<slot>.<id>, so this only matches the
// pre-v0.30.0 standalone container. A cleanup failure must not block the deploy.
const removeLegacyContainer = async (docker, serviceName) => {
    try {
        await docker.getContainer(serviceName).remove({ force: true });
        console.log("Removed legacy monitoring container ✅");
    }
    catch (error) {
        if (error?.statusCode !== 404) {
            console.warn(`Could not remove legacy monitoring container: ${error?.message ?? error}`);
        }
    }
};
const deployMonitoringService = async (docker, serviceName, settings) => {
    await removeLegacyContainer(docker, serviceName);
    try {
        const service = docker.getService(serviceName);
        const inspect = await service.inspect();
        await service.update({
            version: Number.parseInt(inspect.Version.Index),
            ...settings,
            TaskTemplate: {
                ...settings.TaskTemplate,
                ForceUpdate: (inspect.Spec.TaskTemplate.ForceUpdate ?? 0) + 1,
            },
        });
        console.log("Monitoring Updated ✅");
    }
    catch (error) {
        if (error?.statusCode && error.statusCode !== 404) {
            throw error;
        }
        await docker.createService(settings);
        console.log("Monitoring Started ✅");
    }
};
export const setupMonitoring = async (serverId) => {
    const server = await findServerById(serverId);
    const serviceName = "aether-mailer-monitoring";
    const imageName = getMonitoringImage();
    const settings = {
        Name: serviceName,
        TaskTemplate: {
            ContainerSpec: {
                Image: imageName,
                Env: [`METRICS_CONFIG=${JSON.stringify(server?.metricsConfig)}`],
                Mounts: [
                    {
                        Type: "bind",
                        Source: "/var/run/docker.sock",
                        Target: "/var/run/docker.sock",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/sys",
                        Target: "/host/sys",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/etc/os-release",
                        Target: "/etc/os-release",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/proc",
                        Target: "/host/proc",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/etc/aether-mailer/monitoring/monitoring.db",
                        Target: "/app/monitoring.db",
                    },
                ],
            },
            Networks: [{ Target: "host" }],
            Placement: {
                Constraints: ["node.role==manager"],
            },
        },
        Mode: {
            Replicated: {
                Replicas: 1,
            },
        },
    };
    const docker = await getRemoteDocker(serverId);
    await execAsyncRemote(serverId, "mkdir -p /etc/aether-mailer/monitoring && touch /etc/aether-mailer/monitoring/monitoring.db");
    await pullRemoteImage(imageName, serverId);
    await deployMonitoringService(docker, serviceName, settings);
};
export const setupWebMonitoring = async () => {
    const webServerSettings = await getWebServerSettings();
    const serviceName = "aether-mailer-monitoring";
    const imageName = getMonitoringImage();
    const port = webServerSettings?.metricsConfig?.server?.port;
    const settings = {
        Name: serviceName,
        TaskTemplate: {
            ContainerSpec: {
                Image: imageName,
                Env: [
                    `METRICS_CONFIG=${JSON.stringify(webServerSettings?.metricsConfig)}`,
                ],
                Mounts: [
                    {
                        Type: "bind",
                        Source: "/var/run/docker.sock",
                        Target: "/var/run/docker.sock",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/sys",
                        Target: "/host/sys",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/etc/os-release",
                        Target: "/etc/os-release",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/proc",
                        Target: "/host/proc",
                        ReadOnly: true,
                    },
                    {
                        Type: "bind",
                        Source: "/etc/aether-mailer/monitoring/monitoring.db",
                        Target: "/app/monitoring.db",
                    },
                ],
            },
            Placement: {
                Constraints: ["node.role==manager"],
            },
        },
        Mode: {
            Replicated: {
                Replicas: 1,
            },
        },
        EndpointSpec: {
            Ports: [
                {
                    TargetPort: port,
                    PublishedPort: port,
                    Protocol: "tcp",
                    PublishMode: "host",
                },
            ],
        },
    };
    const docker = await getRemoteDocker();
    await execAsync("mkdir -p /etc/aether-mailer/monitoring && touch /etc/aether-mailer/monitoring/monitoring.db");
    await pullImage(imageName);
    await deployMonitoringService(docker, serviceName, settings);
};
