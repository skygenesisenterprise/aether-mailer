import type { scalewayVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type ScalewayConfig = z.infer<typeof scalewayVaultConfigSchema>;
/**
 * Refs are `[folder/]name[:field]`, mirroring how Scaleway splits a secret into
 * a path (folder) and a name. `field` extracts a key from a JSON payload.
 */
export declare const parseScalewayRef: (ref: string) => {
    path: string;
    name: string;
    field: string | null;
};
export declare const scalewayClient: VaultClient<ScalewayConfig>;
export {};
