import type { desecDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type DesecConfig = z.infer<typeof desecDnsConfigSchema>;
export declare const desecClient: DnsClient<DesecConfig>;
export {};
