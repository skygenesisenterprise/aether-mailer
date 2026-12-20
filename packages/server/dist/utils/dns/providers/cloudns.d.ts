import type { cloudnsDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type ClouDnsConfig = z.infer<typeof cloudnsDnsConfigSchema>;
export declare const cloudnsClient: DnsClient<ClouDnsConfig>;
export {};
