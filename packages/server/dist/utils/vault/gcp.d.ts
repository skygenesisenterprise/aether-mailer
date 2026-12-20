import type { gcpVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type GcpConfig = z.infer<typeof gcpVaultConfigSchema>;
export declare const gcpClient: VaultClient<GcpConfig>;
export {};
