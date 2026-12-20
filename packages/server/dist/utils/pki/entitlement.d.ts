import { type EntitlementPayload, type EntitlementVerification } from "./types.js";
/**
 * Signed entitlements.
 *
 * An entitlement answers "what is this instance authorized to use?" and is
 * deliberately *not* part of the certificate: identity and licensing must stay
 * separate. It is produced by Aether Mailer's entitlement authority and verified
 * locally against Aether Mailer's public key, so a `cloud`/`console` install cannot be
 * unlocked by an environment variable alone.
 *
 * Token format (compact, shell-verifiable with `openssl dgst -verify`):
 *
 *   aether-mailer-entitlement-v1.<base64url(payload)>.<base64url(signature)>
 *
 * The signature is RSASSA-PKCS1-v1_5 over the SHA-256 digest of the exact
 * payload bytes, so any canonicalisation drift invalidates verification rather
 * than silently changing the granted capabilities.
 */
export declare const ENTITLEMENT_TOKEN_PREFIX = "aether-mailer-entitlement-v1";
/** Payload bytes that are actually signed / verified. */
export declare const entitlementSigningBytes: (payload: EntitlementPayload) => Buffer;
/**
 * Validates the *shape* of an entitlement payload. Applied after signature
 * verification, so a valid signature over a malformed payload is still refused.
 */
export declare const parseEntitlementPayload: (value: unknown) => {
    valid: true;
    payload: EntitlementPayload;
} | {
    valid: false;
    reason: string;
};
/**
 * Signs an entitlement payload with an RS256 private key. Used by Aether Mailer's
 * entitlement authority and by tests/tooling; never called by a self-hosted
 * instance.
 */
export declare const signEntitlement: (payload: EntitlementPayload, privateKeyPem: string) => string;
/**
 * Verifies an entitlement token against Aether Mailer's public key. Never throws: the
 * reason is returned so the runtime can emit a precise diagnostic.
 */
export declare const verifyEntitlementToken: (token: string, publicKeyPem: string) => EntitlementVerification;
/**
 * Verifies a token and its binding to an instance: signature, expiry and the
 * key fingerprint the entitlement was issued for.
 */
export declare const verifyEntitlementForInstance: (token: string, publicKeyPem: string, options: {
    subjectKeyFingerprint: string;
    now?: Date;
}) => EntitlementVerification;
