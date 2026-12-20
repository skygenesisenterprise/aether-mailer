import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { getGatewayErrorPageConfig } from "../gateway-errors/config.js";
import { getRemoteDocker } from "../utils/servers/remote-docker.js";
export const GATEWAY_ERRORS_RESOURCE_NAME = "aether-mailer-gateway-errors";
export const GATEWAY_ERRORS_INTERNAL_PORT = 8080;
export const GATEWAY_ERRORS_NETWORK = "aether-mailer-network";
const DEFAULT_IMAGE = "ghcr.io/skygenesisenterprise/aether-mailer:latest";
const DEFAULT_VERSION_TAG = "latest";
const arraysEqual = (left, right) => left.length === right.length &&
    left.every((value, index) => value === right[index]);
const toStringArray = (value) => {
    if (Array.isArray(value))
        return value;
    return value ? [value] : [];
};
const hasImageTag = (image) => {
    if (image.includes("@"))
        return true;
    return image.lastIndexOf(":") > image.lastIndexOf("/");
};
const resolveRunningImage = async (docker, serverId) => {
    if (serverId)
        return null;
    try {
        const container = docker.getContainer(os.hostname());
        const inspect = await container.inspect();
        return inspect.Config?.Image?.trim() || null;
    }
    catch {
        return null;
    }
};
export const getGatewayErrorsImage = async (docker, serverId, env) => {
    const explicit = env.AETHER_MAILER_GATEWAY_ERRORS_IMAGE?.trim();
    if (explicit)
        return explicit;
    const runningImage = await resolveRunningImage(docker, serverId);
    if (runningImage)
        return runningImage;
    const configuredImage = env.AETHER_MAILER_IMAGE?.trim();
    if (configuredImage) {
        if (hasImageTag(configuredImage))
            return configuredImage;
        const version = env.AETHER_MAILER_VERSION?.trim() ||
            env.AETHER_MAILER_VERSION_TAG?.trim() ||
            DEFAULT_VERSION_TAG;
        return `${configuredImage}:${version}`;
    }
    return DEFAULT_IMAGE;
};
export const buildGatewayErrorsEnv = (env = process.env) => {
    const config = getGatewayErrorPageConfig(env);
    const values = {
        AETHER_MAILER_GATEWAY_BRAND_NAME: config.brandName,
        AETHER_MAILER_GATEWAY_LOCALE: config.locale,
        AETHER_MAILER_GATEWAY_PORT: String(GATEWAY_ERRORS_INTERNAL_PORT),
        IS_CLOUD: config.isCloud ? "true" : "false",
    };
    if (config.docsUrl)
        values.AETHER_MAILER_GATEWAY_DOCS_URL = config.docsUrl;
    if (config.statusUrl)
        values.AETHER_MAILER_GATEWAY_STATUS_URL = config.statusUrl;
    if (config.supportUrl) {
        values.AETHER_MAILER_GATEWAY_SUPPORT_URL = config.supportUrl;
    }
    return Object.entries(values).map(([key, value]) => `${key}=${value}`);
};
const readGatewayErrorsScript = () => {
    const candidates = [
        process.env.AETHER_MAILER_GATEWAY_ERRORS_SCRIPT_PATH,
        path.join(process.cwd(), "dist/gateway-errors-server.cjs"),
        path.join(process.cwd(), "apps/aether-mailer/dist/gateway-errors-server.cjs"),
    ].filter((candidate) => Boolean(candidate));
    for (const candidate of candidates) {
        try {
            if (existsSync(candidate))
                return readFileSync(candidate, "utf8");
        }
        catch { }
    }
    return null;
};
const resolveGatewayErrorsCommand = (env) => {
    const customCommand = env.AETHER_MAILER_GATEWAY_ERRORS_COMMAND?.trim();
    if (customCommand) {
        return {
            entrypoint: ["/bin/sh", "-lc"],
            args: [customCommand],
            workingDir: env.AETHER_MAILER_GATEWAY_ERRORS_WORKDIR?.trim() || undefined,
        };
    }
    const script = readGatewayErrorsScript();
    if (!script)
        return null;
    return {
        entrypoint: ["node"],
        args: ["-e", script],
    };
};
const detectTraefikMode = async (docker) => {
    try {
        await docker.getService("aether-mailer-traefik").inspect();
        return "service";
    }
    catch {
        return "standalone";
    }
};
const ensureImage = async (docker, image) => {
    try {
        await docker.getImage(image).inspect();
        return;
    }
    catch { }
    await new Promise((resolve, reject) => {
        docker.pull(image, (error, stream) => {
            if (error) {
                reject(error);
                return;
            }
            docker.modem.followProgress(stream, (progressError) => {
                if (progressError) {
                    reject(progressError);
                    return;
                }
                resolve();
            });
        });
    });
};
const upsertContainer = async (docker, image, command, env) => {
    try {
        const existing = docker.getContainer(GATEWAY_ERRORS_RESOURCE_NAME);
        const inspect = await existing.inspect();
        const config = inspect.Config;
        const matches = config.Image === image &&
            arraysEqual(toStringArray(config.Entrypoint), command.entrypoint) &&
            arraysEqual(config.Cmd ?? [], command.args) &&
            arraysEqual(config.Env ?? [], env) &&
            (config.WorkingDir ?? "") === (command.workingDir ?? "");
        if (matches && inspect.State.Running)
            return;
        if (matches && !inspect.State.Running) {
            await existing.start();
            return;
        }
        await existing.remove({ force: true });
    }
    catch { }
    const settings = {
        name: GATEWAY_ERRORS_RESOURCE_NAME,
        Image: image,
        Entrypoint: command.entrypoint,
        Cmd: command.args,
        WorkingDir: command.workingDir,
        Env: env,
        Labels: {
            "traefik.enable": "false",
            "aether-mailer.gateway-errors": "true",
        },
        NetworkingConfig: {
            EndpointsConfig: {
                [GATEWAY_ERRORS_NETWORK]: {},
            },
        },
        HostConfig: {
            RestartPolicy: {
                Name: "always",
            },
        },
    };
    await docker.createContainer(settings);
    await docker.getContainer(GATEWAY_ERRORS_RESOURCE_NAME).start();
};
const upsertService = async (docker, image, command, env) => {
    const settings = {
        Name: GATEWAY_ERRORS_RESOURCE_NAME,
        Labels: {
            "aether-mailer.gateway-errors": "true",
        },
        TaskTemplate: {
            ContainerSpec: {
                Image: image,
                Command: command.entrypoint,
                Args: command.args,
                Dir: command.workingDir,
                Env: env,
            },
            Networks: [{ Target: GATEWAY_ERRORS_NETWORK }],
        },
        Mode: {
            Replicated: {
                Replicas: 1,
            },
        },
    };
    try {
        const service = docker.getService(GATEWAY_ERRORS_RESOURCE_NAME);
        const inspect = await service.inspect();
        const spec = inspect.Spec.TaskTemplate.ContainerSpec;
        const matches = spec.Image === image &&
            arraysEqual(spec.Command ?? [], command.entrypoint) &&
            arraysEqual(spec.Args ?? [], command.args) &&
            arraysEqual(spec.Env ?? [], env) &&
            (spec.Dir ?? "") === (command.workingDir ?? "");
        if (matches)
            return;
        await service.update({
            version: Number.parseInt(inspect.Version.Index, 10),
            ...settings,
            TaskTemplate: {
                ...settings.TaskTemplate,
                ForceUpdate: (inspect.Spec.TaskTemplate.ForceUpdate ?? 0) + 1,
            },
        });
    }
    catch (error) {
        const isMissing = error instanceof Error && /not found|404/i.test(error.message);
        if (!isMissing)
            throw error;
        await docker.createService(settings);
    }
};
export const setupGatewayErrors = async (options = {}) => {
    const env = options.env ?? process.env;
    const command = resolveGatewayErrorsCommand(env);
    if (!command) {
        console.warn("[gateway-errors] no gateway error server script found; skipping setup");
        return;
    }
    try {
        const docker = await getRemoteDocker(options.serverId);
        const image = await getGatewayErrorsImage(docker, options.serverId, env);
        const mode = await detectTraefikMode(docker);
        const environment = buildGatewayErrorsEnv(env);
        await ensureImage(docker, image);
        if (mode === "service") {
            await upsertService(docker, image, command, environment);
        }
        else {
            await upsertContainer(docker, image, command, environment);
        }
        console.log("[gateway-errors] gateway error service is ready");
    }
    catch (error) {
        console.error("[gateway-errors] failed to set up gateway error service", error);
    }
};
