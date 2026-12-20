import type { GameTemplate, GameType, GameVariant } from "./types.js";
export * from "./types.js";
export { minecraftPaperTemplate } from "./minecraft-paper.js";
export declare const GAME_TEMPLATES: GameTemplate[];
export declare const findGameTemplate: (gameType: GameType, variant: GameVariant) => GameTemplate | undefined;
/**
 * Resolves the template for a game server, failing loudly instead of silently
 * deploying with the wrong runtime configuration.
 */
export declare const getGameTemplate: (gameType: GameType, variant: GameVariant) => GameTemplate;
export interface GameTemplateSummary {
    gameType: GameType;
    variant: GameVariant;
    label: string;
    description: string;
    defaultImage: string;
    defaultVersion: string;
    defaultPort: number;
    defaultMemoryLimit: string;
    defaultMemoryReservation: string;
    containerPort: number;
    rconPort: number;
    licenseUrl?: string;
}
export declare const listGameTemplates: () => GameTemplateSummary[];
