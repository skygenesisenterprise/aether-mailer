import { minecraftPaperTemplate } from "./minecraft-paper.js";
export * from "./types.js";
export { minecraftPaperTemplate } from "./minecraft-paper.js";
export const GAME_TEMPLATES = [minecraftPaperTemplate];
export const findGameTemplate = (gameType, variant) => GAME_TEMPLATES.find((template) => template.gameType === gameType && template.variant === variant);
/**
 * Resolves the template for a game server, failing loudly instead of silently
 * deploying with the wrong runtime configuration.
 */
export const getGameTemplate = (gameType, variant) => {
    const template = findGameTemplate(gameType, variant);
    if (!template) {
        throw new Error(`Unsupported game server: ${gameType}/${variant}. Supported: ${GAME_TEMPLATES.map((entry) => `${entry.gameType}/${entry.variant}`).join(", ")}`);
    }
    return template;
};
export const listGameTemplates = () => GAME_TEMPLATES.map(({ gameType, variant, label, description, defaultImage, defaultVersion, defaultPort, defaultMemoryLimit, defaultMemoryReservation, containerPort, rconPort, licenseUrl, }) => ({
    gameType,
    variant,
    label,
    description,
    defaultImage,
    defaultVersion,
    defaultPort,
    defaultMemoryLimit,
    defaultMemoryReservation,
    containerPort,
    rconPort,
    licenseUrl,
}));
