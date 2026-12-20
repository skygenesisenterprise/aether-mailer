import type { technitiumDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type DnsClient } from "./types.js";
type TechnitiumConfig = z.infer<typeof technitiumDnsConfigSchema>;
export declare const technitiumClient: DnsClient<TechnitiumConfig>;
export {};
