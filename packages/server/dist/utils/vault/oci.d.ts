import type { ociVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type OciConfig = z.infer<typeof ociVaultConfigSchema>;
export declare const ociClient: VaultClient<OciConfig>;
export {};
