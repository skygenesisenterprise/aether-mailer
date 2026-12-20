import { type apiCreateCertificate, certificates } from "../db/schema/index.js";
import type { z } from "zod";
export type Certificate = typeof certificates.$inferSelect;
/** Days before expiration at which a certificate is considered expiring. */
export declare const CERTIFICATE_EXPIRING_DAYS = 30;
export type CertificateStatus = "pending" | "active" | "expiring" | "expired";
/**
 * Certificate metadata safe to expose through the API. `privateKey` is
 * deliberately absent: it is secret material and never leaves the server.
 */
export type CertificatePublic = Omit<Certificate, "privateKey"> & {
    status: CertificateStatus;
    daysUntilExpiration: number | null;
};
/** Inventory row: a public certificate plus its target server label. */
export type CertificateInventoryItem = CertificatePublic & {
    server: {
        name: string;
        ipAddress: string;
    } | null;
};
/**
 * Derives the lifecycle state Aether Mailer displays. Mirrors the states of issue #59:
 * a certificate without validity dates cannot be judged yet, so it stays
 * `pending` until its metadata has been extracted.
 */
export declare const getCertificateStatus: (certificate: Pick<Certificate, "notBefore" | "notAfter">, now?: Date) => CertificateStatus;
export declare const toPublicCertificate: (certificate: Certificate) => CertificatePublic;
export declare const findCertificateById: (certificateId: string) => Promise<{
    autoRenew: boolean | null;
    certificateData: string;
    certificateId: string;
    certificatePath: string;
    commonName: string | null;
    createdAt: Date;
    issuer: string | null;
    name: string;
    notAfter: Date | null;
    notBefore: Date | null;
    organizationId: string;
    privateKey: string;
    serverId: string | null;
    subjectAltNames: string[] | null;
    updatedAt: Date;
}>;
export interface ResolverUsage {
    domainId: string;
    host: string;
}
/**
 * Domains and the control plane that reference a certificate resolver. Used to
 * refuse deleting a certificate that is still serving traffic. A resolver name
 * is the certificate's `certificatePath`: that is the directory Traefik watches
 * and the value users pick in the domain form.
 */
export declare const findResolverUsage: (resolver: string) => Promise<ResolverUsage[]>;
export declare const createCertificate: (certificateData: z.infer<typeof apiCreateCertificate> & {
    certificatePath?: string;
}, organizationId: string) => Promise<{
    autoRenew: boolean | null;
    certificateData: string;
    certificateId: string;
    certificatePath: string;
    commonName: string | null;
    createdAt: Date;
    issuer: string | null;
    name: string;
    notAfter: Date | null;
    notBefore: Date | null;
    organizationId: string;
    privateKey: string;
    serverId: string | null;
    subjectAltNames: string[] | null;
    updatedAt: Date;
}>;
/** Routes referencing a certificate through a persisted TLS plan. */
export declare const findTlsPlanCertificateUsage: (certificate: Certificate) => Promise<{
    host: string;
}[]>;
export declare const removeCertificateById: (certificateId: string) => Promise<{
    autoRenew: boolean | null;
    certificateData: string;
    certificateId: string;
    certificatePath: string;
    commonName: string | null;
    createdAt: Date;
    issuer: string | null;
    name: string;
    notAfter: Date | null;
    notBefore: Date | null;
    organizationId: string;
    privateKey: string;
    serverId: string | null;
    subjectAltNames: string[] | null;
    updatedAt: Date;
}[]>;
export declare function certificateDirectory(name: string, remote: boolean): string;
/**
 * Keep the active generation and a bounded set of recent generations.
 * Never remove material referenced by certificate.yml or by the previous
 * operational pointer. Ordering uses real file modification times, not random
 * generation-name ordering. If active references cannot be read, cleanup is
 * skipped instead of deleting potentially operational material.
 */
export declare const cleanupCertificateGenerations: (certificate: Certificate, keep?: number, preserve?: Set<string>) => Promise<void>;
export declare const createCertificateFiles: (certificate: Certificate) => Promise<void>;
export declare const updateCertificate: (certificateId: string, updates: {
    name?: string;
    certificateData?: string;
    privateKey?: string;
}) => Promise<{
    certificateId: string;
    name: string;
    certificateData: string;
    privateKey: string;
    certificatePath: string;
    autoRenew: boolean | null;
    organizationId: string;
    serverId: string | null;
    notBefore: Date | null;
    notAfter: Date | null;
    issuer: string | null;
    commonName: string | null;
    subjectAltNames: string[] | null;
    createdAt: Date;
    updatedAt: Date;
}>;
/** Certificates of an organization, without any secret material. */
export declare const findCertificatesByOrganization: (organizationId: string) => Promise<CertificateInventoryItem[]>;
export declare const findPublicCertificateById: (certificateId: string) => Promise<CertificatePublic>;
