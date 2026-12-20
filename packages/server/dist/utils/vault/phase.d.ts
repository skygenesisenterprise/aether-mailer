import type { phaseVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type PhaseConfig = z.infer<typeof phaseVaultConfigSchema>;
export declare const phaseClient: VaultClient<PhaseConfig>;
export {};
