import { isAetherMailerCapability, productCapabilities, protectedProducts, } from "./types.js";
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
export const capabilityLabels = {
    "self.hosted": "Self-hosted",
    "self.local-registry": "Local registry",
    "self.offline": "Offline operation",
    "cloud.control-plane": "Cloud control plane",
    "cloud.managed-services": "Managed services",
    "cloud.fleet": "Fleet management",
    "console.instance-management": "Instance management",
    "console.fleet": "Fleet management",
    "console.remote-management": "Remote management",
};
export const capabilityDescriptions = {
    "self.hosted": "Run the full Aether Mailer control plane on your own host.",
    "self.local-registry": "Host and serve container images from a registry on the instance.",
    "self.offline": "Operate without any permanent connectivity to Aether Mailer services.",
    "cloud.control-plane": "Run the managed Aether Mailer Cloud control plane.",
    "cloud.managed-services": "Offer Aether Mailer-operated managed services to tenants.",
    "cloud.fleet": "Manage a fleet of Aether Mailer instances from the cloud.",
    "console.instance-management": "Manage individual Aether Mailer instances.",
    "console.fleet": "Manage groups of instances from the Console.",
    "console.remote-management": "Perform privileged remote operations on managed instances.",
};
/**
 * Evaluates the capabilities of an instance from its product and an optional
 * verified entitlement. Unknown capabilities are dropped; capabilities not
 * declared for the product are refused even when an entitlement claims them.
 */
export const evaluateCapabilities = (options) => {
    const requiresEntitlement = protectedProducts.includes(options.product);
    const allowDefaults = options.allowProductDefaults ?? !requiresEntitlement;
    const declared = productCapabilities[options.product];
    const grantedByEntitlement = options.entitlement?.capabilities ?? [];
    const granted = allowDefaults
        ? new Set([...declared, ...grantedByEntitlement])
        : new Set(grantedByEntitlement);
    // Never hand out a capability that is not part of the product's declared set.
    const capabilities = declared.filter((capability) => granted.has(capability));
    const missingCapabilities = declared.filter((capability) => !capabilities.includes(capability));
    return {
        product: options.product,
        capabilities,
        missingCapabilities,
        requiresEntitlement,
        entitlementRequired: requiresEntitlement && capabilities.length < declared.length,
        has: (capability) => hasCapability(capabilities, capability),
    };
};
/**
 * Whether a set of capabilities includes one. Accepts the dot-namespaced ids;
 * an unknown id is always false so a typo cannot grant access by accident.
 */
export const hasCapability = (capabilities, capability) => isAetherMailerCapability(capability) && capabilities.includes(capability);
/**
 * Maps legacy flavour signals to a product. This is a *hint* only and must never
 * be the sole basis for unlocking a protected product; the entitlement's product
 * is authoritative.
 */
export const resolveProductHint = (options) => {
    const explicit = (options.product ?? "").toLowerCase();
    if (explicit === "cloud")
        return "cloud";
    if (explicit === "console")
        return "console";
    if (explicit === "self")
        return "self";
    const flavor = (options.flavor ?? "").toLowerCase();
    if (flavor === "cloud")
        return "cloud";
    if (flavor === "console")
        return "console";
    if (options.isCloud)
        return "cloud";
    return "self";
};
