const MINECRAFT_EULA_URL = "https://aka.ms/MinecraftEULA";
const MINECRAFT_CONTAINER_PORT = 25565;
const MINECRAFT_RCON_PORT = 25575;
const toMinecraftMemory = (bytes, fallbackMb) => {
    const parsed = Number(bytes);
    const mib = Number.isFinite(parsed) && parsed > 0
        ? Math.floor(parsed / (1024 * 1024))
        : fallbackMb;
    return `${Math.max(512, mib)}M`;
};
const ENV_KEY_REGEX = /^[A-Za-z_][A-Za-z0-9_]*$/;
const sanitizeSettings = (settings) => {
    if (!settings) {
        return {};
    }
    const result = {};
    for (const [key, value] of Object.entries(settings)) {
        if (!ENV_KEY_REGEX.test(key) || value === null || value === undefined) {
            continue;
        }
        result[key] = String(value);
    }
    return result;
};
/**
 * Minecraft Java (Paper) served by the `itzg/minecraft-server` image.
 *
 * Only gameplay traffic is published on the host. RCON stays inside the
 * container and is reached through `docker exec`, so the password never
 * needs a published port.
 */
export const minecraftPaperTemplate = {
    gameType: "minecraft",
    variant: "paper",
    label: "Minecraft Java (Paper)",
    description: "Minecraft Java server running Paper, with RCON, persistent world volume and backups.",
    defaultImage: "itzg/minecraft-server:java21",
    defaultVersion: "latest",
    defaultPort: MINECRAFT_CONTAINER_PORT,
    defaultMemoryLimit: "2147483648",
    defaultMemoryReservation: "1073741824",
    containerPort: MINECRAFT_CONTAINER_PORT,
    rconPort: MINECRAFT_RCON_PORT,
    licenseUrl: MINECRAFT_EULA_URL,
    buildEnv: ({ gameServer, rconPassword }) => {
        const settings = sanitizeSettings(gameServer.settings);
        return {
            ...settings,
            // Managed values always win over free-form settings.
            EULA: "TRUE",
            TYPE: "PAPER",
            VERSION: gameServer.version || "latest",
            SERVER_PORT: String(MINECRAFT_CONTAINER_PORT),
            MEMORY: toMinecraftMemory(gameServer.memoryLimit, 2048),
            MOTD: gameServer.motd || gameServer.name,
            DIFFICULTY: gameServer.difficulty,
            MODE: gameServer.gamemode,
            MAX_PLAYERS: String(gameServer.maxPlayers),
            ONLINE_MODE: gameServer.onlineMode ? "TRUE" : "FALSE",
            ENFORCE_WHITELIST: gameServer.whitelistEnabled ? "TRUE" : "FALSE",
            ENABLE_RCON: "true",
            RCON_PORT: String(MINECRAFT_RCON_PORT),
            RCON_PASSWORD: rconPassword,
        };
    },
};
