import { type CertificateAuthority } from "./ca.js";
import { type IdentityDiagnostic, type InstanceIdentity, type AetherMailerProduct } from "./types.js";
/**
 * Local instance identity store (issue #75 §1, §3).
 *
 * Everything lives under `identityDir` (default `/etc/aether-mailer/identity`):
 *
 *   instance.key  — private key, mode 0600, never leaves the instance
 *   instance.crt  — signed instance certificate
 *   ca.crt        — trust anchor to validate the identity chain
 *   ca.key        — local CA signing key (self-hosted only), mode 0600
 *   identity.json — non-secret identity metadata
 *   entitlement.token — optional Aether Mailer-signed entitlement (cloud/console)
 *
 * Private keys are never returned by a public API and never included in the
 * secret-free `InstanceIdentity` projection.
 */
export interface IdentityFiles {
    directory: string;
    privateKeyPath: string;
    certificatePath: string;
    trustAnchorPath: string;
    caKeyPath: string;
    documentPath: string;
    entitlementPath: string;
    revocationsPath: string;
}
export declare const identityFileNames: {
    readonly privateKey: "instance.key";
    readonly certificate: "instance.crt";
    readonly trustAnchor: "ca.crt";
    readonly caKey: "ca.key";
    readonly document: "identity.json";
    readonly entitlement: "entitlement.token";
    readonly revocations: "revocations.json";
};
export declare const identityFiles: (identityDir: string) => IdentityFiles;
export interface GenerateIdentityOptions {
    identityDir: string;
    product?: AetherMailerProduct;
    instanceId?: string;
    keySize?: number;
    validityDays?: number;
    subjectAltNames?: string[];
    now?: Date;
    /** Overwrite an existing identity. Default false to protect live keys. */
    force?: boolean;
    /** Embed the identity document in the certificate. Default true. */
    includeIdentityExtension?: boolean;
}
export interface GeneratedInstanceIdentity {
    identity: InstanceIdentity;
    files: IdentityFiles;
    /** Public key, returned only to the caller performing the bootstrap. */
    publicKeyPem: string;
}
/**
 * Bootstraps a self-hosted instance identity entirely locally: generates the key
 * pair, creates a local trust anchor and signs the instance certificate. No
 * network access is required and no Aether Mailer account is involved.
 */
export declare const generateLocalInstanceIdentity: (options: GenerateIdentityOptions) => GeneratedInstanceIdentity;
/** Reads the local CA private key and certificate, for rotation. */
export declare const loadLocalCertificateAuthority: (identityDir: string) => CertificateAuthority | null;
export interface RawIdentityFiles {
    privateKey: string | null;
    certificate: string | null;
    trustAnchor: string | null;
    document: string | null;
    entitlementToken: string | null;
}
export declare const readRawIdentityFiles: (identityDir: string) => RawIdentityFiles;
export interface InstanceIdentityLoadResult {
    identity: InstanceIdentity | null;
    /** Raw Aether Mailer-signed token, still to be verified by the caller. */
    entitlementToken: string | null;
    diagnostics: IdentityDiagnostic[];
    files: IdentityFiles;
    publicKeyFingerprint: string | null;
}
/**
 * Loads and locally validates the instance identity. Never throws: a missing or
 * broken identity yields diagnostics so the runtime can explain what is wrong.
 */
export declare const loadInstanceIdentity: (identityDir: string, options?: {
    now?: Date;
}) => InstanceIdentityLoadResult;
/** Persists a Aether Mailer-signed entitlement token, mode 0600. */
export declare const writeEntitlementToken: (identityDir: string, token: string) => void;
/**
 * Reads the local revocation list: SHA-256 certificate fingerprints to refuse,
 * one per line (JSON array also accepted). Kept local so revocation does not
 * introduce an online dependency for self-hosted installs.
 */
export declare const loadRevokedFingerprints: (identityDir: string) => string[];
/** True when the certificate fingerprint is present in the revocation list. */
export declare const isIdentityRevoked: (identityDir: string, fingerprint: string) => boolean;
/**
 * Rotates the instance certificate: a fresh key pair is issued by the existing
 * local CA, keeping the same instance id and product. The previous certificate
 * is archived next to the new one so a failed rollout stays recoverable.
 */
export declare const rotateLocalInstanceIdentity: (options: {
    identityDir: string;
    validityDays?: number;
    subjectAltNames?: string[];
    now?: Date;
}) => GeneratedInstanceIdentity;
