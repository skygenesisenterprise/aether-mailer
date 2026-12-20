import type { awsParameterStoreVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import type { VaultClient } from "./types.js";
type AwsParameterStoreConfig = z.infer<typeof awsParameterStoreVaultConfigSchema>;
export declare const awsParameterStoreClient: VaultClient<AwsParameterStoreConfig>;
export {};
