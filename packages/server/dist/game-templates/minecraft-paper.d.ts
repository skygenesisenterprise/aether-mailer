import type { GameTemplate } from "./types.js";
/**
 * Minecraft Java (Paper) served by the `itzg/minecraft-server` image.
 *
 * Only gameplay traffic is published on the host. RCON stays inside the
 * container and is reached through `docker exec`, so the password never
 * needs a published port.
 */
export declare const minecraftPaperTemplate: GameTemplate;
