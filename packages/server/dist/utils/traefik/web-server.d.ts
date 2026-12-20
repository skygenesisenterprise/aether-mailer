import type { webServerSettings } from "../../db/schema/web-server-settings.js";
import type { FileConfig } from "./file-types.js";
export declare const updateServerTraefik: (settings: typeof webServerSettings.$inferSelect | null, newHost: string | null) => Promise<void>;
export declare const dashboardConfig: (settings: typeof webServerSettings.$inferSelect | null, newHost: string) => FileConfig;
export declare const updateLetsEncryptEmail: (newEmail: string | null) => Promise<void>;
export declare const readMainConfig: () => string | null;
export declare const writeMainConfig: (traefikConfig: string) => void;
