import type { hashicorpVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type HashicorpConfig = z.infer<typeof hashicorpVaultConfigSchema>;
export declare const hashicorpClient: VaultClient<HashicorpConfig>;
export {};
