import type { infomaniakDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import { type DnsClient } from "./types.js";
type InfomaniakConfig = z.infer<typeof infomaniakDnsConfigSchema>;
export declare const infomaniakClient: DnsClient<InfomaniakConfig>;
export {};
