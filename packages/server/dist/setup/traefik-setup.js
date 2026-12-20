import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, } from "node:fs";
import path from "node:path";
import { parse as parseToml } from "toml";
import { parse, stringify } from "yaml";
import { paths } from "../constants/index.js";
import { getRemoteDocker } from "../utils/servers/remote-docker.js";
import { writeGatewayErrorsConfig } from "../utils/traefik/gateway-errors.js";
import { setupGatewayErrors } from "./gateway-errors-setup.js";
export const TRAEFIK_SSL_PORT = Number.parseInt(process.env.TRAEFIK_SSL_PORT, 10) || 443;
export const TRAEFIK_PORT = Number.parseInt(process.env.TRAEFIK_PORT, 10) || 80;
export const TRAEFIK_HTTP3_PORT = Number.parseInt(process.env.TRAEFIK_HTTP3_PORT, 10) || 443;
export const TRAEFIK_VERSION = process.env.TRAEFIK_VERSION || "3.6.25";
export const initializeStandaloneTraefik = async ({ env, serverId, additionalPorts = [], } = {}) => {
    const { MAIN_TRAEFIK_PATH, DYNAMIC_TRAEFIK_PATH } = paths(!!serverId);
    const imageName = `traefik:v${TRAEFIK_VERSION}`;
    const containerName = "aether-mailer-traefik";
    const exposedPorts = {
        [`${TRAEFIK_PORT}/tcp`]: {},
        [`${TRAEFIK_SSL_PORT}/tcp`]: {},
        [`${TRAEFIK_HTTP3_PORT}/udp`]: {},
    };
    const portBindings = {
        [`${TRAEFIK_PORT}/tcp`]: [{ HostPort: TRAEFIK_PORT.toString() }],
        [`${TRAEFIK_SSL_PORT}/tcp`]: [{ HostPort: TRAEFIK_SSL_PORT.toString() }],
        [`${TRAEFIK_HTTP3_PORT}/udp`]: [
            { HostPort: TRAEFIK_HTTP3_PORT.toString() },
        ],
    };
    const enableDashboard = additionalPorts.some((port) => port.targetPort === 8080);
    if (enableDashboard) {
        exposedPorts["8080/tcp"] = {};
        // Administration API stays reachable only from the host loopback.
        portBindings["8080/tcp"] = [{ HostPort: "8080", HostIp: "127.0.0.1" }];
    }
    for (const port of additionalPorts) {
        const portKey = `${port.targetPort}/${port.protocol ?? "tcp"}`;
        exposedPorts[portKey] = {};
        portBindings[portKey] = [{ HostPort: port.publishedPort.toString() }];
    }
    const settings = {
        name: containerName,
        Image: imageName,
        NetworkingConfig: {
            EndpointsConfig: {
                "aether-mailer-network": {},
            },
        },
        ExposedPorts: exposedPorts,
        HostConfig: {
            RestartPolicy: {
                Name: "always",
            },
            Binds: [
                `${MAIN_TRAEFIK_PATH}/traefik.yml:/etc/traefik/traefik.yml`,
                `${DYNAMIC_TRAEFIK_PATH}:/etc/aether-mailer/traefik/dynamic`,
                "/var/run/docker.sock:/var/run/docker.sock",
            ],
            PortBindings: portBindings,
        },
        Env: env,
    };
    const docker = await getRemoteDocker(serverId);
    try {
        await docker.pull(imageName);
        await new Promise((resolve) => setTimeout(resolve, 3000));
        console.log("Traefik Image Pulled ✅");
    }
    catch (error) {
        console.log("Traefik Image Not Found: Pulling ", error);
    }
    try {
        const container = docker.getContainer(containerName);
        await container.remove({ force: true });
        await new Promise((resolve) => setTimeout(resolve, 5000));
    }
    catch { }
    try {
        await docker.createContainer(settings);
        const newContainer = docker.getContainer(containerName);
        await newContainer.start();
        console.log("Traefik Started ✅");
    }
    catch (error) {
        console.log("Traefik Not Found: Starting ", error);
    }
    await setupGatewayErrors({ serverId });
    await writeGatewayErrorsConfig(serverId);
};
export const initializeTraefikService = async ({ env, additionalPorts = [], serverId, }) => {
    const { MAIN_TRAEFIK_PATH, DYNAMIC_TRAEFIK_PATH } = paths(!!serverId);
    const imageName = `traefik:v${TRAEFIK_VERSION}`;
    const appName = "aether-mailer-traefik";
    const settings = {
        Name: appName,
        TaskTemplate: {
            ContainerSpec: {
                Image: imageName,
                Env: env,
                Mounts: [
                    {
                        Type: "bind",
                        Source: `${MAIN_TRAEFIK_PATH}/traefik.yml`,
                        Target: "/etc/traefik/traefik.yml",
                    },
                    {
                        Type: "bind",
                        Source: DYNAMIC_TRAEFIK_PATH,
                        Target: "/etc/aether-mailer/traefik/dynamic",
                    },
                    {
                        Type: "bind",
                        Source: "/var/run/docker.sock",
                        Target: "/var/run/docker.sock",
                    },
                ],
            },
            Networks: [{ Target: "aether-mailer-network" }],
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
                    TargetPort: 443,
                    PublishedPort: TRAEFIK_SSL_PORT,
                    PublishMode: "host",
                    Protocol: "tcp",
                },
                {
                    TargetPort: 443,
                    PublishedPort: TRAEFIK_SSL_PORT,
                    PublishMode: "host",
                    Protocol: "udp",
                },
                {
                    TargetPort: 80,
                    PublishedPort: TRAEFIK_PORT,
                    PublishMode: "host",
                    Protocol: "tcp",
                },
                ...additionalPorts.map((port) => ({
                    TargetPort: port.targetPort,
                    PublishedPort: port.publishedPort,
                    Protocol: port.protocol,
                    PublishMode: "host",
                })),
            ],
        },
    };
    const docker = await getRemoteDocker(serverId);
    try {
        const service = docker.getService(appName);
        const inspect = await service.inspect();
        await service.update({
            version: Number.parseInt(inspect.Version.Index, 10),
            ...settings,
            TaskTemplate: {
                ...settings.TaskTemplate,
                ForceUpdate: inspect.Spec.TaskTemplate.ForceUpdate + 1,
            },
        });
        console.log("Traefik Updated ✅");
    }
    catch {
        await docker.createService(settings);
        console.log("Traefik Started ✅");
    }
    await setupGatewayErrors({ serverId });
    await writeGatewayErrorsConfig(serverId);
};
export const createDefaultServerTraefikConfig = () => {
    const { DYNAMIC_TRAEFIK_PATH } = paths();
    const configFilePath = path.join(DYNAMIC_TRAEFIK_PATH, "aether-mailer.yml");
    if (existsSync(configFilePath)) {
        console.log("Default traefik config already exists");
        return;
    }
    const appName = "aether-mailer";
    const serviceURLDefault = `http://${appName}:3000`;
    const config = {
        http: {
            routers: {
                [`${appName}-router-app`]: {
                    rule: `Host(\`${appName}.docker.localhost\`) && PathPrefix(\`/\`)`,
                    service: `${appName}-service-app`,
                    entryPoints: ["web"],
                },
            },
            services: {
                [`${appName}-service-app`]: {
                    loadBalancer: {
                        servers: [{ url: serviceURLDefault }],
                        passHostHeader: true,
                    },
                },
            },
        },
    };
    const yamlStr = stringify(config);
    mkdirSync(DYNAMIC_TRAEFIK_PATH, { recursive: true });
    writeFileSync(path.join(DYNAMIC_TRAEFIK_PATH, `${appName}.yml`), yamlStr, "utf8");
};
export const getDefaultTraefikConfig = () => {
    const configObject = {
        global: {
            sendAnonymousUsage: false,
        },
        providers: {
            ...(process.env.NODE_ENV === "development"
                ? {
                    docker: {
                        defaultRule: "Host(`{{ trimPrefix `/` .Name }}.docker.localhost`)",
                    },
                }
                : {
                    swarm: {
                        exposedByDefault: false,
                        watch: true,
                    },
                    docker: {
                        exposedByDefault: false,
                        watch: true,
                        network: "aether-mailer-network",
                    },
                }),
            file: {
                directory: "/etc/aether-mailer/traefik/dynamic",
                watch: true,
            },
        },
        entryPoints: {
            web: {
                address: `:${TRAEFIK_PORT}`,
            },
            websecure: {
                address: `:${TRAEFIK_SSL_PORT}`,
                http3: {
                    advertisedPort: TRAEFIK_HTTP3_PORT,
                },
                ...(process.env.NODE_ENV === "production" && {
                    http: { tls: {} },
                }),
            },
            traefik: {
                address: "127.0.0.1:8080",
            },
        },
        api: {
            insecure: true,
        },
        ...(process.env.NODE_ENV === "production" && {
            certificatesResolvers: {
                letsencrypt: {
                    acme: {
                        storage: "/etc/aether-mailer/traefik/dynamic/acme.json",
                        httpChallenge: {
                            entryPoint: "web",
                        },
                    },
                },
            },
        }),
    };
    const yamlStr = stringify(configObject);
    return yamlStr;
};
export const getDefaultServerTraefikConfig = () => {
    const configObject = {
        providers: {
            swarm: {
                exposedByDefault: false,
                watch: true,
            },
            docker: {
                exposedByDefault: false,
                watch: true,
                network: "aether-mailer-network",
            },
            file: {
                directory: "/etc/aether-mailer/traefik/dynamic",
                watch: true,
            },
        },
        entryPoints: {
            web: {
                address: `:${TRAEFIK_PORT}`,
            },
            websecure: {
                address: `:${TRAEFIK_SSL_PORT}`,
                http3: {
                    advertisedPort: TRAEFIK_HTTP3_PORT,
                },
                http: { tls: {} },
            },
            traefik: {
                address: "127.0.0.1:8080",
            },
        },
        api: {
            insecure: true,
        },
        certificatesResolvers: {
            letsencrypt: {
                acme: {
                    storage: "/etc/aether-mailer/traefik/dynamic/acme.json",
                    httpChallenge: {
                        entryPoint: "web",
                    },
                },
            },
        },
    };
    const yamlStr = stringify(configObject);
    return yamlStr;
};
export const createDefaultTraefikConfig = () => {
    const { MAIN_TRAEFIK_PATH, DYNAMIC_TRAEFIK_PATH } = paths();
    const mainConfig = path.join(MAIN_TRAEFIK_PATH, "traefik.yml");
    const acmeJsonPath = path.join(DYNAMIC_TRAEFIK_PATH, "acme.json");
    if (existsSync(acmeJsonPath)) {
        chmodSync(acmeJsonPath, "600");
    }
    // Create the traefik directory first
    mkdirSync(MAIN_TRAEFIK_PATH, { recursive: true });
    // Check if traefik.yml exists and handle the case where it might be a directory
    if (existsSync(mainConfig)) {
        const stats = statSync(mainConfig);
        if (stats.isDirectory()) {
            // If traefik.yml is a directory, remove it
            console.log("Found traefik.yml as directory, removing it...");
            rmSync(mainConfig, { recursive: true, force: true });
        }
        else if (stats.isFile()) {
            console.log("Main config already exists");
            return;
        }
    }
    const yamlStr = getDefaultTraefikConfig();
    writeFileSync(mainConfig, yamlStr, "utf8");
    console.log("Traefik config created successfully");
};
export const getDefaultMiddlewares = () => {
    const defaultMiddlewares = {
        http: {
            middlewares: {
                "redirect-to-https": {
                    redirectScheme: {
                        scheme: "https",
                        permanent: true,
                    },
                },
            },
        },
    };
    const yamlStr = stringify(defaultMiddlewares);
    return yamlStr;
};
// Administrators may keep the shared redirect in another provider file.
export function hasDashboardRedirect(directory = paths().DYNAMIC_TRAEFIK_PATH) {
    if (!existsSync(directory))
        return false;
    const entries = readdirSync(directory, { withFileTypes: true });
    // Try the shared file before opening unrelated application configs.
    entries.sort((a, b) => Number(b.name === "middlewares.yml") - Number(a.name === "middlewares.yml"));
    return entries.some((entry) => {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory())
            return hasDashboardRedirect(file);
        if (!entry.isFile() || !/\.(ya?ml|toml)$/i.test(entry.name))
            return false;
        try {
            const content = readFileSync(file, "utf8");
            if (!content.includes("redirect-to-https"))
                return false;
            const config = /\.toml$/i.test(entry.name) ? parseToml(content) : parse(content);
            return !!config?.http?.middlewares?.["redirect-to-https"];
        }
        catch {
            return false;
        }
    });
}
export const createDefaultMiddlewares = () => {
    const { DYNAMIC_TRAEFIK_PATH } = paths();
    const middlewaresPath = path.join(DYNAMIC_TRAEFIK_PATH, "middlewares.yml");
    if (existsSync(middlewaresPath) || hasDashboardRedirect()) {
        console.log("Default middlewares already exists");
        return;
    }
    const yamlStr = getDefaultMiddlewares();
    mkdirSync(DYNAMIC_TRAEFIK_PATH, { recursive: true });
    writeFileSync(middlewaresPath, yamlStr, "utf8");
};
