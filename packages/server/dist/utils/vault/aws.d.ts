import type { awsVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import type { VaultClient } from "./types.js";
type AwsConfig = z.infer<typeof awsVaultConfigSchema>;
export declare const awsClient: VaultClient<AwsConfig>;
export {};
