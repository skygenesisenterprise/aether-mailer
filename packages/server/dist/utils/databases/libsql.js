import { resolveServiceNetworks } from "../../services/network.js";
import { calculateResources, generateBindMounts, generateConfigContainer, generateFileMounts, generateVolumeMounts, prepareEnvironmentVariables, } from "../docker/utils.js";
import { getRemoteDocker } from "../servers/remote-docker.js";
import { withResolvedVaultRefs } from "../vault/index.js";
export const buildLibsql = async (rawLibsql) => {
    const libsql = await withResolvedVaultRefs(rawLibsql);
    const { appName, env, externalPort, externalGRPCPort, externalAdminPort, memoryLimit, memoryReservation, databaseUser, databasePassword, sqldNode, sqldPrimaryUrl, cpuLimit, cpuReservation, command, mounts, enableNamespaces, } = libsql;
    const basicAuth = Buffer.from(`${databaseUser}:${databasePassword}`, "utf-8").toString("base64");
    const defaultLibsqlEnv = `SQLD_NODE="${sqldNode}"\nSQLD_HTTP_AUTH="basic:${basicAuth}"${env ? `\n${env}` : ""}${sqldNode === "replica" ? `\nSQLD_PRIMARY_URL="${sqldPrimaryUrl}"` : ""}`;
    const resolvedNetworks = await resolveServiceNetworks(libsql);
    const { HealthCheck, RestartPolicy, Placement, Labels, Mode, RollbackConfig, UpdateConfig, } = generateConfigContainer(libsql);
    const resources = calculateResources({
        memoryLimit,
        memoryReservation,
        cpuLimit,
        cpuReservation,
    });
    const envVariables = prepareEnvironmentVariables(defaultLibsqlEnv, libsql.environment.project.env, libsql.environment.env);
    const volumesMount = generateVolumeMounts(mounts);
    const bindsMount = generateBindMounts(mounts);
    const filesMount = generateFileMounts(appName, libsql);
    const docker = await getRemoteDocker(libsql.serverId);
    let finalCommand = command ??
        "sqld --db-path iku.db --http-listen-addr 0.0.0.0:8080 --grpc-listen-addr 0.0.0.0:5001 --admin-listen-addr 0.0.0.0:5000";
    if (enableNamespaces) {
        finalCommand += " --enable-namespaces";
    }
    const settings = {
        Name: appName,
        TaskTemplate: {
            ContainerSpec: {
                HealthCheck,
                Image: "ghcr.io/tursodatabase/libsql-server:v0.24.32",
                Env: envVariables,
                Mounts: [...volumesMount, ...bindsMount, ...filesMount],
                ...(finalCommand
                    ? {
                        Command: ["/bin/sh"],
                        Args: ["-c", finalCommand],
                    }
                    : {}),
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
        EndpointSpec: {
            Mode: "dnsrr",
            Ports: [
                ...(externalPort
                    ? [
                        {
                            Protocol: "tcp",
                            TargetPort: 8080,
                            PublishedPort: externalPort,
                            PublishMode: "host",
                        },
                    ]
                    : []),
                ...(externalGRPCPort
                    ? [
                        {
                            Protocol: "tcp",
                            TargetPort: 5001,
                            PublishedPort: externalGRPCPort,
                            PublishMode: "host",
                        },
                    ]
                    : []),
                ...(externalAdminPort
                    ? [
                        {
                            Protocol: "tcp",
                            TargetPort: 5000,
                            PublishedPort: externalAdminPort,
                            PublishMode: "host",
                        },
                    ]
                    : []),
            ],
        },
        UpdateConfig: libsql.updateConfigSwarm ?? {
            Parallelism: 1,
            Order: "stop-first",
            FailureAction: "rollback",
        },
    };
    try {
        const service = docker.getService(appName);
        const inspect = await service.inspect();
        await service.update({
            version: Number.parseInt(inspect.Version.Index),
            ...settings,
        });
    }
    catch {
        await docker.createService(settings);
    }
};
