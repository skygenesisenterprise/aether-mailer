import type { GameServer } from "../db/schema/index.js";
export type GameType = GameServer["gameType"];
export type GameVariant = GameServer["variant"];
export interface GameTemplateContext {
    /** Persisted configuration of the game server being provisioned. */
    gameServer: GameServer;
    /** RCON password resolved from the encrypted column. */
    rconPassword: string;
}
/**
 * A game template knows how to turn a `game_server` row into the environment
 * of the container that runs the game. Everything that is game specific
 * (image defaults, ports, EULA, env names) lives here so the deployment
 * pipeline stays generic.
 */
export interface GameTemplate {
    gameType: GameType;
    variant: GameVariant;
    label: string;
    description: string;
    /** Image used when the operator does not override it. */
    defaultImage: string;
    /** Version selector (e.g. Minecraft `latest`, `1.21.4`). */
    defaultVersion: string;
    /** Default host port published for gameplay traffic. */
    defaultPort: number;
    /** Default memory limit in bytes (mirrors the quota unit). */
    defaultMemoryLimit: string;
    /** Default memory reservation in bytes. */
    defaultMemoryReservation: string;
    /** Port the game listens on inside the container. */
    containerPort: number;
    /** RCON port inside the container, never published on the host. */
    rconPort: number;
    /** URL of the license the operator must accept explicitly. */
    licenseUrl?: string;
    /** Builds the container environment for this game. */
    buildEnv: (ctx: GameTemplateContext) => Record<string, string>;
}
