import type { route53DnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "./types.js";
type Route53Config = z.infer<typeof route53DnsConfigSchema>;
export declare const route53Client: DnsClient<Route53Config>;
export {};
