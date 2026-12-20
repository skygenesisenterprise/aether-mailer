import type { gandiDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type GandiConfig = z.infer<typeof gandiDnsConfigSchema>;
export declare const gandiClient: DnsClient<GandiConfig>;
export {};
