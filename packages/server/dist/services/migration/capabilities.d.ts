import type { CapabilityMatrix } from "./types.js";
/**
 * Capabilities really present in Aether Mailer.
 * The engine maps to these native concepts only; it never invents a second
 * permanent Dokploy-specific business model.
 */
export declare const AETHER_MAILER_DESTINATION_CAPABILITIES: CapabilityMatrix;
export declare const AETHER_MAILER_SOURCE_CAPABILITIES: CapabilityMatrix;
/**
 * Aether Mailer -> Dokploy export adapter declares what the target Dokploy
 * version really supports. Unknown versions fail closed as to-verify.
 */
export declare const DOKPLOY_DESTINATION_CAPABILITIES: CapabilityMatrix;
export declare const DOKPLOY_SOURCE_CAPABILITIES: CapabilityMatrix;
