import type { vaultwardenVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type VaultwardenConfig = z.infer<typeof vaultwardenVaultConfigSchema>;
export declare const vaultwardenClient: VaultClient<VaultwardenConfig>;
export {};
