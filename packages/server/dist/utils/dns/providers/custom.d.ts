import type { customDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type CustomConfig = z.infer<typeof customDnsConfigSchema>;
export declare const customClient: DnsClient<CustomConfig>;
export {};
