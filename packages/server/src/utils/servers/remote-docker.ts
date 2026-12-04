import { docker } from "@aether-mailer/server/constants";
import { findServerById } from "@aether-mailer/server/services/server";
import Dockerode from "dockerode";

export const getRemoteDocker = async (serverId?: string | null) => {
	if (!serverId) return docker;
	const server = await findServerById(serverId);
	if (!server.sshKeyId)
		throw new Error(
			`Deployment server "${server.name}" is not connected over SSH. Connect it before running workload operations.`,
		);
	const dockerode = new Dockerode({
		host: server.ipAddress,
		port: server.port,
		username: server.username,
		protocol: "ssh",
		// @ts-ignore
		sshOptions: {
			privateKey: server.sshKey?.privateKey,
		},
	});

	return dockerode;
};
