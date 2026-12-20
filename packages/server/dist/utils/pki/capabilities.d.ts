import { type EntitlementPayload, type AetherMailerCapability, type AetherMailerProduct } from "./types.js";
/**
 * Central capability evaluation (issue #75 §5).
 *
 * Product authorization must not be scattered across `IS_CLOUD`, proprietary
 * checks and ad-hoc flags. Every decision funnels through `evaluateCapabilities`
 * and `hasCapability`, so there is a single source of truth that both the
 * runtime and the UI can query:
 *
 *   installation.hasCapability("cloud.fleet")
 *
 * Legacy `AETHER_MAILER_FLAVOR` / `IS_CLOUD` values are only ever *hints*: a protected
 * product's capabilities come from a signed entitlement, never from the
 * environment.
 */
export declare const capabilityLabels: Record<AetherMailerCapability, string>;
export declare const capabilityDescriptions: Record<AetherMailerCapability, string>;
export interface CapabilityEvaluation {
    product: AetherMailerProduct;
    /** Effective capabilities the instance may use. */
    capabilities: AetherMailerCapability[];
    /** Capabilities of the product that were not granted. */
    missingCapabilities: AetherMailerCapability[];
    /** Whether the product requires a signed entitlement to be usable. */
    requiresEntitlement: boolean;
    /** True when a protected product is missing its entitlement. */
    entitlementRequired: boolean;
    /** True when the double check exposes a capability not declared for the product. */
    has: (capability: string) => boolean;
}
/**
 * Evaluates the capabilities of an instance from its product and an optional
 * verified entitlement. Unknown capabilities are dropped; capabilities not
 * declared for the product are refused even when an entitlement claims them.
 */
export declare const evaluateCapabilities: (options: {
    product: AetherMailerProduct;
    entitlement?: EntitlementPayload | null;
    /** Self-hosted keeps its built-in capabilities even without an entitlement. */
    allowProductDefaults?: boolean;
}) => CapabilityEvaluation;
/**
 * Whether a set of capabilities includes one. Accepts the dot-namespaced ids;
 * an unknown id is always false so a typo cannot grant access by accident.
 */
export declare const hasCapability: (capabilities: readonly AetherMailerCapability[], capability: string) => boolean;
/**
 * Maps legacy flavour signals to a product. This is a *hint* only and must never
 * be the sole basis for unlocking a protected product; the entitlement's product
 * is authoritative.
 */
export declare const resolveProductHint: (options: {
    /** Explicit product override (AETHER_MAILER_PRODUCT); wins over every hint. */
    product?: string | null;
    flavor?: string | null;
    isCloud?: boolean;
}) => AetherMailerProduct;
