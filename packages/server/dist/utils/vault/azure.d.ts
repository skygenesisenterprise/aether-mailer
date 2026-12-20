import type { azureVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type AzureConfig = z.infer<typeof azureVaultConfigSchema>;
export declare const azureClient: VaultClient<AzureConfig>;
export {};
