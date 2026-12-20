import type { genericVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type GenericConfig = z.infer<typeof genericVaultConfigSchema>;
export declare const genericClient: VaultClient<GenericConfig>;
export {};
