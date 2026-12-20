import type { GameServer } from "../../db/schema/index.js";
import type { GameTemplate } from "../../game-templates/index.js";
export interface GameServerPortMapping {
    publishedPort: number;
    targetPort: number;
    protocol: "tcp" | "udp";
}
/**
 * Game servers live in their own directory so their env file (which contains
 * the RCON password) is separate from application and compose artefacts.
 */
export declare const getGameServerDirectory: (appName: string, serverId?: string | null) => string;
export declare const getGameServerEnvPath: (appName: string, serverId?: string | null) => string;
/** Docker container name. It is unique per server thanks to `appName`. */
export declare const getGameServerContainerName: (appName: string) => string;
export declare const buildGameServerEnvFile: (env: Record<string, string>) => string;
/**
 * Builds the `docker run` invocation for a standalone (non Swarm) container.
 *
 * Game servers are stateful and single-instance, so Swarm brings no benefit
 * and makes `docker exec` based console access awkward. The container is
 * labelled with its id so the runtime can find it without trusting the name.
 */
export declare const getGameServerDeployCommand: ({ gameServer, template, ports, }: {
    gameServer: GameServer;
    template: GameTemplate;
    ports: GameServerPortMapping[];
}) => string;
export declare const buildGameServerDeployScript: ({ gameServer, template, envFile, ports, }: {
    gameServer: GameServer;
    template: GameTemplate;
    envFile: string;
    ports: GameServerPortMapping[];
}) => string;
