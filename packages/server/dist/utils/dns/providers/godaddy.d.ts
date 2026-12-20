import type { godaddyDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type GoDaddyConfig = z.infer<typeof godaddyDnsConfigSchema>;
export declare const godaddyClient: DnsClient<GoDaddyConfig>;
export {};
