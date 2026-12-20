import { type cloudflareDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type DnsClient } from "./types.js";
type CloudflareConfig = z.infer<typeof cloudflareDnsConfigSchema>;
export declare const cloudflareClient: DnsClient<CloudflareConfig>;
export {};
