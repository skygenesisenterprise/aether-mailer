import type { namecheapDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type NamecheapConfig = z.infer<typeof namecheapDnsConfigSchema>;
export declare const namecheapClient: DnsClient<NamecheapConfig>;
export {};
