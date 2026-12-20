import type { ovhDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type DnsClient } from "./types.js";
type OvhConfig = z.infer<typeof ovhDnsConfigSchema>;
export declare const ovhClient: DnsClient<OvhConfig>;
export {};
