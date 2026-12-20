import type { bunnyDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type BunnyConfig = z.infer<typeof bunnyDnsConfigSchema>;
export declare const bunnyClient: DnsClient<BunnyConfig>;
export {};
