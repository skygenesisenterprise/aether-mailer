import type { ns1DnsConfigSchema } from "../../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "../types.js";
type Ns1Config = z.infer<typeof ns1DnsConfigSchema>;
export declare const ns1Client: DnsClient<Ns1Config>;
export {};
