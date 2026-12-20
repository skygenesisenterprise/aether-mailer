import "reflect-metadata";
import forge from "node-forge";
export interface CertificateSubjectAltNames {
    dnsNames: string[];
    ipAddresses: string[];
}
export interface ParsedCertificate {
    subject: string;
    commonName: string | null;
    issuer: string;
    serialNumber: string;
    notBefore: Date;
    notAfter: Date;
    publicKeyFingerprint: string;
    san: CertificateSubjectAltNames;
    /** Every hostname the certificate can be served for, CN included. */
    hostnames: string[];
}
export interface CertificateValidationOptions {
    /** Hostnames the certificate must cover, e.g. the domains using it. */
    requiredHostnames?: string[];
    /** Refuse certificates that are expired or not valid yet. Default true. */
    requireValidPeriod?: boolean;
    /** Days of remaining validity below which the certificate is reported as expiring. Default 30. */
    expiringWithinDays?: number;
}
export interface CertificateValidationResult {
    valid: boolean;
    certificate: ParsedCertificate | null;
    errors: string[];
    warnings: string[];
    expired: boolean;
    expiringSoon: boolean;
    /** Hostnames from `requiredHostnames` not covered by the certificate SANs. */
    missingHostnames: string[];
}
/**
 * Wildcard matching per RFC 6125: a single leading `*` label matches exactly one
 * label, so `*.example.com` covers `a.example.com` but not `a.b.example.com`.
 */
export declare const hostnameMatchesCertificate: (hostname: string, pattern: string) => boolean;
export declare const parseCertificate: (pem: string) => ParsedCertificate;
export declare function verifyChain(pem: string, requireTrust?: boolean, roots?: readonly string[]): boolean;
/**
 * Parses a private key and derives its public key so it can be compared with the
 * certificate. Accepts PKCS#1, PKCS#8 and SEC1 keys.
 */
export declare const parsePrivateKey: (pem: string, passphrase?: string) => forge.pki.rsa.PrivateKey | forge.pki.PrivateKey;
export declare const privateKeyMatchesCertificate: (certificatePem: string, privateKeyPem: string) => boolean;
/**
 * Validates an imported certificate chain and key. Never throws: every problem
 * is reported so the UI can explain exactly why an upload was rejected.
 */
export declare const validateCertificate: (certificateData: string, privateKey: string, options?: CertificateValidationOptions) => CertificateValidationResult;
/**
 * Whether a certificate can serve a hostname. IP addresses are matched against
 * the IP SANs, hostnames against the DNS SANs and the common name.
 */
export declare const certificateCoversHostname: (certificate: ParsedCertificate, hostname: string) => boolean;
export interface CertificateChainEntry {
    index: number;
    isLeaf: boolean;
    commonName: string | null;
    issuer: string;
    notAfter: string | null;
    daysUntilExpiration: number | null;
    unparsable: boolean;
}
/**
 * Describes every certificate of a bundled chain, leaf first. Intermediates are
 * reported individually because a chain that expires before its leaf breaks
 * clients long after the leaf itself looks healthy.
 */
export declare const getCertificateChainDetails: (pem: string, now?: Date) => CertificateChainEntry[];
