import type { onepasswordVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type OnePasswordConfig = z.infer<typeof onepasswordVaultConfigSchema>;
export declare const onepasswordClient: VaultClient<OnePasswordConfig>;
export {};
