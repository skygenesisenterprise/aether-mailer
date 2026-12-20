import type { digitaloceanDnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type DigitalOceanConfig = z.infer<typeof digitaloceanDnsConfigSchema>;
export declare const digitaloceanClient: DnsClient<DigitalOceanConfig>;
export {};
