import type { powerdnsDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type DnsClient } from "./types.js";
type PowerdnsConfig = z.infer<typeof powerdnsDnsConfigSchema>;
export declare const powerdnsClient: DnsClient<PowerdnsConfig>;
export {};
