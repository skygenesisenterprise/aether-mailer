import type { infisicalVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type InfisicalConfig = z.infer<typeof infisicalVaultConfigSchema>;
export declare const infisicalClient: VaultClient<InfisicalConfig>;
export {};
