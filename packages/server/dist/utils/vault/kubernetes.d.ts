import type { kubernetesVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type VaultClient } from "./types.js";
type KubernetesConfig = z.infer<typeof kubernetesVaultConfigSchema>;
export declare const kubernetesClient: VaultClient<KubernetesConfig>;
export {};
