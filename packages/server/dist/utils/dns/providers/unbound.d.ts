import type { unboundDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type UnboundConfig = z.infer<typeof unboundDnsConfigSchema>;
export declare const unboundClient: DnsClient<UnboundConfig>;
export {};
