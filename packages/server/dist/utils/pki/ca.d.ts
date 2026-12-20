import forge from "node-forge";
import { type AetherMailerCapability, type AetherMailerProduct } from "./types.js";
/**
 * Native PKI / certificate authority (issue #75 §2).
 *
 * Aether Mailer's trust model has two layers:
 *  - an offline **root** trust anchor, and
 *  - **issuing** CAs that sign instance certificates.
 *
 * Self-hosted instances bootstrap a *local* root and issuing CA so they can
 * validate their own trust chain without any online dependency. Cloud/Console
 * chain to a Aether Mailer-issued CA. Either way, CA private keys never leave the
 * machine that generated them and are never returned by a public API.
 *
 * Only X.509 primitives are used here so instance certificates stay
 * interoperable and usable for mTLS.
 */
export interface InstanceKeyPair {
    privateKey: forge.pki.rsa.PrivateKey;
    publicKey: forge.pki.rsa.PublicKey;
    privateKeyPem: string;
    publicKeyPem: string;
}
export interface CertificateAuthority {
    /** Human-readable CA name, shown in diagnostics. */
    commonName: string;
    privateKey: forge.pki.rsa.PrivateKey;
    certificate: forge.pki.Certificate;
    certificatePem: string;
    privateKeyPem: string;
    /** SHA-256 fingerprint of the CA certificate, colon-separated hex. */
    fingerprint: string;
}
export interface IssuedCertificate {
    certificate: forge.pki.Certificate;
    certificatePem: string;
    fingerprint: string;
}
export declare const DEFAULT_KEY_SIZE = 2048;
export declare const DEFAULT_CA_VALIDITY_DAYS = 3650;
export declare const DEFAULT_INSTANCE_VALIDITY_DAYS = 825;
/**
 * SHA-256 fingerprint of a certificate, colon-separated uppercase hex — the
 * canonical form operators compare against out-of-band sources.
 */
export declare const certificateFingerprint: (certificate: forge.pki.Certificate) => string;
/**
 * Generates an RSA key pair. Uses Node's crypto for speed and converts to
 * node-forge, which is what the X.509 builder consumes.
 */
export declare const generateInstanceKeyPair: (keySize?: number) => InstanceKeyPair;
/** SHA-256 fingerprint (hex, no separators) of a public key, used for binding. */
export declare const publicKeyFingerprint: (publicKey: forge.pki.PublicKey) => string;
/**
 * Creates a self-signed root certificate authority. For self-hosted this is the
 * instance's own offline trust anchor; for Aether Mailer it is the published root
 * whose private key is kept offline.
 */
export declare const createRootCertificateAuthority: (options?: {
    commonName?: string;
    organization?: string;
    keySize?: number;
    validityDays?: number;
    now?: Date;
}) => CertificateAuthority;
/**
 * Creates an issuing CA signed by a parent CA. The issuing key is the one that
 * signs instance certificates, so it can be rotated without touching the root.
 */
export declare const createIssuingCertificateAuthority: (options: {
    parent: CertificateAuthority;
    commonName?: string;
    organization?: string;
    keySize?: number;
    validityDays?: number;
    now?: Date;
}) => CertificateAuthority;
/**
 * Issues an instance identity certificate signed by the given issuing CA. The
 * certificate carries the identity document in a private extension and is
 * usable for mTLS.
 */
export declare const issueInstanceCertificate: (options: {
    issuer: CertificateAuthority;
    publicKey: forge.pki.PublicKey;
    instanceId: string;
    product: AetherMailerProduct;
    capabilities: AetherMailerCapability[];
    subjectKeyFingerprint: string;
    createdAt?: Date;
    validityDays?: number;
    subjectAltNames?: string[];
    now?: Date;
    serialNumber?: string;
    /** Embed the identity document in the certificate. Default true. */
    includeIdentityExtension?: boolean;
}) => IssuedCertificate;
