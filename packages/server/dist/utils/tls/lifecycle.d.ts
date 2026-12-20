/**
 * Unified certificate lifecycle model shared by the native ACME engine and
 * runtime diagnostics. Renewal scheduling and runtime verification scheduling
 * are independent: a certificate can be due for verification while its renewal
 * is still far away (and vice versa).
 */
export type CertificateLifecycleStatus = "PENDING" | "ISSUING" | "ISSUED" | "DEPLOYING" | "DEPLOYED" | "VERIFYING" | "OPERATIONAL" | "DEGRADED" | "FAILED" | "STAGING_VALIDATED";
export interface CertificateLifecycle {
    status: CertificateLifecycleStatus;
    certificateId: string | null;
    fingerprint: string | null;
    lastIssuedAt: number | null;
    lastDeployedAt: number | null;
    lastVerifiedAt: number | null;
    nextVerificationAt: number | null;
    nextRenewalAt: number | null;
    failureCode: string | null;
    failureCount: number;
    recoveryAttempts?: number;
    /** Legacy scheduler fields kept for backward-compatible checkpoints. */
    next: number;
    failures: number;
    code?: string;
    verifiedAt?: number;
}
export declare const verificationIntervalMs: () => number;
export declare const degradedRetryMs: () => number;
export declare const emptyLifecycle: () => CertificateLifecycle;
/**
 * Next wake-up for the scheduler must be the earliest of verification and
 * renewal. Legacy checkpoints only stored `next`; map them into the lifecycle
 * without losing their retry information.
 */
export declare const normalizeLifecycle: (raw: Partial<CertificateLifecycle> | undefined) => CertificateLifecycle;
export declare const nextSchedule: (lifecycle: CertificateLifecycle, now?: number) => {
    status: CertificateLifecycleStatus;
    certificateId: string | null;
    fingerprint: string | null;
    lastIssuedAt: number | null;
    lastDeployedAt: number | null;
    lastVerifiedAt: number | null;
    nextVerificationAt: number | null;
    nextRenewalAt: number | null;
    failureCode: string | null;
    failureCount: number;
    recoveryAttempts?: number;
    failures: number;
    code?: string;
    verifiedAt?: number;
    next: number;
};
export declare const isVerificationDue: (lifecycle: CertificateLifecycle | undefined, now?: number) => boolean;
