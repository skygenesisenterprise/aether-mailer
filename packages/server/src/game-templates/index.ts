import { minecraftPaperTemplate } from "./minecraft-paper";
import type { GameTemplate, GameType, GameVariant } from "./types";

export * from "./types";
export { minecraftPaperTemplate } from "./minecraft-paper";

export const GAME_TEMPLATES: GameTemplate[] = [minecraftPaperTemplate];

export const findGameTemplate = (
	gameType: GameType,
	variant: GameVariant,
): GameTemplate | undefined =>
	GAME_TEMPLATES.find(
		(template) =>
			template.gameType === gameType && template.variant === variant,
	);

/**
 * Resolves the template for a game server, failing loudly instead of silently
 * deploying with the wrong runtime configuration.
 */
export const getGameTemplate = (
	gameType: GameType,
	variant: GameVariant,
): GameTemplate => {
	const template = findGameTemplate(gameType, variant);
	if (!template) {
		throw new Error(
			`Unsupported game server: ${gameType}/${variant}. Supported: ${GAME_TEMPLATES.map(
				(entry) => `${entry.gameType}/${entry.variant}`,
			).join(", ")}`,
		);
	}
	return template;
};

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

export const listGameTemplates = (): GameTemplateSummary[] =>
	GAME_TEMPLATES.map(
		({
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
		}) => ({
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
		}),
	);
