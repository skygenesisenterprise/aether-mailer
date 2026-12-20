import forge from "node-forge";
import { type InstanceCertificateInfo, type InstanceIdentityDocument, type InstanceIdentityStatus } from "./types.js";
/**
 * Extracts the Aether Mailer identity document from an instance certificate. Throws
 * when the certificate does not carry a valid document.
 */
export declare const parseIdentityDocument: (certificate: forge.pki.Certificate) => InstanceIdentityDocument;
/** Identity document stored next to the certificate, for certs built without the extension. */
export declare const parseIdentityDocumentJson: (raw: string) => InstanceIdentityDocument;
/** Non-throwing variant, for callers that fall back to identity.json. */
export declare const tryParseIdentityDocument: (certificate: forge.pki.Certificate) => InstanceIdentityDocument | null;
/** Public metadata of an instance certificate, independent of the extension. */
export interface CertificateMetadata {
    serialNumber: string;
    fingerprint: string;
    subjectCommonName: string | null;
    issuerCommonName: string | null;
    notBefore: Date;
    notAfter: Date;
    subjectKeyFingerprint: string;
}
export declare const parseCertificateMetadata: (pem: string) => CertificateMetadata;
export type InstanceCertificateParse = {
    valid: true;
    info: InstanceCertificateInfo;
} | {
    valid: false;
    error: string;
};
/** Parses an instance certificate without throwing. */
export declare const tryParseInstanceCertificate: (pem: string) => InstanceCertificateParse;
/**
 * Merges an identity document with the certificate metadata. The fingerprint is
 * taken from the certificate's public key, never from the (self-asserted)
 * document, so the binding always reflects the actual key.
 */
export declare const composeInstanceCertificateInfo: (document: InstanceIdentityDocument, metadata: CertificateMetadata) => InstanceCertificateInfo;
/** Composes identity info from a known document and the certificate metadata. */
export declare const buildInstanceCertificateInfo: (pem: string, document: InstanceIdentityDocument) => InstanceCertificateInfo;
/** Parses an instance certificate into its public metadata. */
export declare const parseInstanceCertificate: (pem: string) => InstanceCertificateInfo;
export interface ChainVerificationResult {
    valid: boolean;
    errors: string[];
    /** Full identity info when an identity document could be resolved. */
    info: InstanceCertificateInfo | null;
    /** Certificate metadata, available even without an identity document. */
    metadata: CertificateMetadata | null;
}
/**
 * Verifies an instance certificate chains to `trustAnchorPem` and is currently
 * valid. The chain is walked leaf → intermediates → trust anchor, checking the
 * signature, the issuer/subject link and the validity window at every step.
 */ export declare const verifyCertificateChain: (options: {
    leafPem: string;
    trustAnchorPem: string;
    intermediatePems?: string[];
    now?: Date;
    /** Document to use when the certificate has no identity extension (installer). */
    identityDocumentFallback?: InstanceIdentityDocument | null;
}) => ChainVerificationResult;
/** Whole days between now and a date; negative once it has passed. */
export declare const daysUntil: (date: Date, now?: Date) => number;
/** Lifecycle status derived from the certificate validity window. */
export declare const getIdentityStatus: (notAfter: Date, now?: Date) => InstanceIdentityStatus;
export declare const describeIdentityStatus: (status: InstanceIdentityStatus) => string;
