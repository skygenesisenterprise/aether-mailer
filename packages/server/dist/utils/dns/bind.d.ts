import type { bindDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "./types.js";
type BindConfig = z.infer<typeof bindDnsConfigSchema>;
export declare const bindClient: DnsClient<BindConfig>;
export {};
