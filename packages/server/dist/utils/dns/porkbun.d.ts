import type { porkbunDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type DnsClient } from "./types.js";
type PorkbunConfig = z.infer<typeof porkbunDnsConfigSchema>;
export declare const porkbunClient: DnsClient<PorkbunConfig>;
export {};
