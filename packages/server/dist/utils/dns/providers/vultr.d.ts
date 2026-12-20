import type { vultrDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type VultrConfig = z.infer<typeof vultrDnsConfigSchema>;
export declare const vultrClient: DnsClient<VultrConfig>;
export {};
