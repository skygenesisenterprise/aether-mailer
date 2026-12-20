import type { hetznerDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type HetznerConfig = z.infer<typeof hetznerDnsConfigSchema>;
export declare const hetznerClient: DnsClient<HetznerConfig>;
export {};
