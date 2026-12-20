import type { dopplerVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type DopplerConfig = z.infer<typeof dopplerVaultConfigSchema>;
export declare const dopplerClient: VaultClient<DopplerConfig>;
export {};
