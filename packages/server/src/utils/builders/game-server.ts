import { join } from "node:path";
import { paths } from "@aether-mailer/server/constants";
import type { GameServer } from "@aether-mailer/server/db/schema";
import type { GameTemplate } from "@aether-mailer/server/game-templates";
import { quote } from "shell-quote";

export interface GameServerPortMapping {
	publishedPort: number;
	targetPort: number;
	protocol: "tcp" | "udp";
}

/**
 * Game servers live in their own directory so their env file (which contains
 * the RCON password) is separate from application and compose artefacts.
 */
export const getGameServerDirectory = (
	appName: string,
	serverId?: string | null,
) => join(paths(!!serverId).BASE_PATH, "game-servers", appName);

export const getGameServerEnvPath = (
	appName: string,
	serverId?: string | null,
) => join(getGameServerDirectory(appName, serverId), "game.env");

/** Docker container name. It is unique per server thanks to `appName`. */
export const getGameServerContainerName = (appName: string) => appName;

const sanitizeEnvValue = (value: string) =>
	// An env file is line based: collapse newlines and strip NUL so a value
	// like a multi-line MOTD can never inject an extra variable.
	value.replace(/\r\n/g, "\\n").replace(/\n/g, "\\n").replace(/\0/g, "");

export const buildGameServerEnvFile = (env: Record<string, string>) =>
	`${Object.entries(env)
		.filter(([key]) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(key))
		.map(([key, value]) => `${key}=${sanitizeEnvValue(value)}`)
		.join("\n")}\n`;

const nanoCpusToCpus = (nanoCpus: string | null) => {
	const parsed = Number(nanoCpus);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		return null;
	}
	return Number((parsed / 1_000_000_000).toFixed(3));
};

/**
 * Builds the `docker run` invocation for a standalone (non Swarm) container.
 *
 * Game servers are stateful and single-instance, so Swarm brings no benefit
 * and makes `docker exec` based console access awkward. The container is
 * labelled with its id so the runtime can find it without trusting the name.
 */
export const getGameServerDeployCommand = ({
	gameServer,
	template,
	ports,
}: {
	gameServer: GameServer;
	template: GameTemplate;
	ports: GameServerPortMapping[];
}) => {
	const containerName = getGameServerContainerName(gameServer.appName);
	const envPath = getGameServerEnvPath(gameServer.appName, gameServer.serverId);
	const image = gameServer.image || template.defaultImage;

	const args: string[] = [
		"run",
		"-d",
		"--name",
		containerName,
		"--restart",
		"unless-stopped",
		"--label",
		`aether-mailer.game-server=${gameServer.gameServerId}`,
		"--env-file",
		envPath,
		"--volume",
		`${gameServer.dataVolumeName}:/data`,
	];

	if (gameServer.memoryLimit) {
		args.push("--memory", gameServer.memoryLimit);
	}
	if (gameServer.memoryReservation) {
		args.push("--memory-reservation", gameServer.memoryReservation);
	}
	const cpus = nanoCpusToCpus(gameServer.cpuLimit);
	if (cpus) {
		args.push("--cpus", String(cpus));
	}
	const cpuReservation = nanoCpusToCpus(gameServer.cpuReservation);
	if (cpuReservation) {
		args.push("--cpu-shares", String(Math.max(2, Math.round(cpuReservation * 1024))));
	}

	for (const port of ports) {
		args.push(
			"--publish",
			`${port.publishedPort}:${port.targetPort}/${port.protocol}`,
		);
	}

	args.push(image);

	return `docker ${args.map((arg) => quote([arg])).join(" ")}`;
};

export const buildGameServerDeployScript = ({
	gameServer,
	template,
	envFile,
	ports,
}: {
	gameServer: GameServer;
	template: GameTemplate;
	envFile: string;
	ports: GameServerPortMapping[];
}) => {
	const containerName = getGameServerContainerName(gameServer.appName);
	const envPath = getGameServerEnvPath(gameServer.appName, gameServer.serverId);
	const deployCommand = getGameServerDeployCommand({
		gameServer,
		template,
		ports,
	});
	const encoded = Buffer.from(envFile, "utf8").toString("base64");

	return `
set -e
mkdir -p ${quote([getGameServerDirectory(gameServer.appName, gameServer.serverId)])}
echo ${quote([encoded])} | base64 -d > ${quote([envPath])}
chmod 600 ${quote([envPath])}

echo "Pulling image ${gameServer.image || template.defaultImage}..."
docker pull ${quote([gameServer.image || template.defaultImage])}

echo "Removing previous container if it exists..."
docker rm -f ${quote([containerName])} >/dev/null 2>&1 || true

echo "Starting game server..."
${deployCommand}

echo "Game server started ✅"
`;
};
