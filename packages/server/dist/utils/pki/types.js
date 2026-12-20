/**
 * Aether Mailer Instance Identity & Certificate Authority — domain model.
 *
 * This module is intentionally separate from:
 *  - `utils/tls/certificate` (application TLS certificates served by Traefik), and
 *  - `utils/identity` (human/IdP identity providers: OIDC, SAML, LDAP).
 *
 * It answers the two distinct questions of issue #75:
 *  - **Identity** — *who is this Aether Mailer instance?* → a locally generated key
 *    pair and its X.509 certificate.
 *  - **Entitlement** — *what is it authorized to use?* → a Aether Mailer-signed token
 *    that grants a product and its capabilities.
 *
 * Identity is not licensing: a valid certificate never by itself grants a
 * capability, and a capability never authenticates an instance.
 */
/**
 * Aether Mailer distribution/flavor running on the host.
 *
 * `self` is free and autonomous: it bootstraps a local trust anchor and needs no
 * contact with Aether Mailer services. `cloud` and `console` are protected products
 * that require a Aether Mailer-signed entitlement.
 */
export const aether-mailerProducts = ["self", "cloud", "console"];
export const aether-mailerProductLabels = {
    self: "Self-hosted",
    cloud: "Aether Mailer Cloud",
    console: "Aether Mailer Console",
};
/**
 * Capability ids, namespaced by product. Centrally evaluated by the application
 * instead of scattered `IS_CLOUD` / proprietary checks.
 *
 * Ids are dot-namespaced so `installation.hasCapability("cloud.fleet")` reads
 * naturally. The set is closed and validated: an unknown capability is never
 * trusted because it arrived in a token.
 */
export const aether-mailerCapabilities = [
    "self.hosted",
    "self.local-registry",
    "self.offline",
    "cloud.control-plane",
    "cloud.managed-services",
    "cloud.fleet",
    "console.instance-management",
    "console.fleet",
    "console.remote-management",
];
/** Capabilities granted by default to each product. */
export const productCapabilities = {
    self: ["self.hosted", "self.local-registry", "self.offline"],
    cloud: ["cloud.control-plane", "cloud.managed-services", "cloud.fleet"],
    console: [
        "console.instance-management",
        "console.fleet",
        "console.remote-management",
    ],
};
/**
 * Products that must present a Aether Mailer-signed entitlement. `self` is deliberately
 * absent: self-hosted must keep working with no online dependency.
 */
export const protectedProducts = [
    "cloud",
    "console",
];
export const isAetherMailerProduct = (value) => aether-mailerProducts.includes(value);
export const isAetherMailerCapability = (value) => aether-mailerCapabilities.includes(value);
/**
 * Private-extension OID carrying the instance identity document in the X.509
 * certificate. The pen is a placeholder until Aether Mailer's IANA PEN is assigned;
 * it only has to stay stable for the lifetime of issued certificates.
 */
export const AETHER_MAILER_IDENTITY_EXTENSION_OID = "1.3.6.1.4.1.99999.1.1";
/** Version of the instance identity extension payload. */
export const INSTANCE_IDENTITY_EXTENSION_VERSION = 1;
/** Days of remaining validity below which an identity is reported as expiring. */
export const INSTANCE_IDENTITY_EXPIRING_DAYS = 30;
export const TRUST_ANCHOR_LABELS = {
    local: "Local instance CA",
    aether-mailer: "Aether Mailer issuing CA",
};
export const INSTANCE_IDENTITY_STATUS_LABELS = {
    unprovisioned: "Not provisioned",
    active: "Active",
    expiring: "Expiring soon",
    expired: "Expired",
    invalid: "Invalid",
    revoked: "Revoked",
};
