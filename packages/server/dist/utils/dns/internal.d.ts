import { type aether-mailerInternalDnsConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import type { DnsClient } from "./types.js";
type InternalConfig = z.infer<typeof aether-mailerInternalDnsConfigSchema>;
/**
 * The first-party adapter is scoped to a single provider row: zones and records
 * are stored by Aether Mailer itself, so the provider id has to travel with the
 * config. It is attached by the service layer before the client is called.
 */
export interface InternalConfigWithProvider extends InternalConfig {
    dnsProviderId: string;
    organizationId: string;
}
export declare const internalDnsClient: DnsClient<InternalConfigWithProvider>;
export {};
