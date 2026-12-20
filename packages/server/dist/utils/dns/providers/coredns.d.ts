import type { corednsDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type CoreDnsConfig = z.infer<typeof corednsDnsConfigSchema>;
export declare const corednsClient: DnsClient<CoreDnsConfig>;
export {};
