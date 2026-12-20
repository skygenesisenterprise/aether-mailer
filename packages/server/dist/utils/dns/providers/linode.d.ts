import type { linodeDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type LinodeConfig = z.infer<typeof linodeDnsConfigSchema>;
export declare const linodeClient: DnsClient<LinodeConfig>;
export {};
