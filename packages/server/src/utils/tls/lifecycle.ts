/**
 * Unified certificate lifecycle model shared by the native ACME engine and
 * runtime diagnostics. Renewal scheduling and runtime verification scheduling
 * are independent: a certificate can be due for verification while its renewal
 * is still far away (and vice versa).
 */
export type CertificateLifecycleStatus =
	| "PENDING"
	| "ISSUING"
	| "ISSUED"
	| "DEPLOYING"
	| "DEPLOYED"
	| "VERIFYING"
	| "OPERATIONAL"
	| "DEGRADED"
	| "FAILED"
	| "STAGING_VALIDATED";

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

export const verificationIntervalMs = () => {
	const raw = Number(process.env.AETHER_MAILER_TLS_VERIFY_INTERVAL_MS ?? "");
	const value = Number.isFinite(raw) && raw > 0 ? raw : 60 * 60 * 1000;
	return Math.min(24 * 60 * 60 * 1000, Math.max(60 * 1000, value));
};

export const degradedRetryMs = () => {
	const raw = Number(process.env.AETHER_MAILER_TLS_DEGRADED_RETRY_MS ?? "");
	const value = Number.isFinite(raw) && raw > 0 ? raw : 60 * 1000;
	return Math.min(60 * 60 * 1000, Math.max(15 * 1000, value));
};

export const emptyLifecycle = (): CertificateLifecycle => ({
	status: "PENDING",
	certificateId: null,
	fingerprint: null,
	lastIssuedAt: null,
	lastDeployedAt: null,
	lastVerifiedAt: null,
	nextVerificationAt: null,
	nextRenewalAt: null,
	failureCode: null,
	failureCount: 0,
	recoveryAttempts: 0,
	next: 0,
	failures: 0,
});

/**
 * Next wake-up for the scheduler must be the earliest of verification and
 * renewal. Legacy checkpoints only stored `next`; map them into the lifecycle
 * without losing their retry information.
 */
export const normalizeLifecycle = (raw: Partial<CertificateLifecycle> | undefined): CertificateLifecycle => {
	const base = emptyLifecycle();
	if (!raw) return base;
	return {
		...base,
		...raw,
		failureCode: raw.failureCode ?? raw.code ?? null,
		failures: raw.failures ?? raw.failureCount ?? 0,
		failureCount: raw.failureCount ?? raw.failures ?? 0,
		next: raw.next ?? 0,
		verifiedAt: raw.verifiedAt ?? raw.lastVerifiedAt ?? undefined,
		code: raw.code ?? raw.failureCode ?? undefined,
	};
};

export const nextSchedule = (lifecycle: CertificateLifecycle, now = Date.now()) => {
	const candidates = [lifecycle.nextRenewalAt, lifecycle.nextVerificationAt].filter(
		(value): value is number => typeof value === "number" && value > 0,
	);
	const next = candidates.length ? Math.min(...candidates) : now + verificationIntervalMs();
	return { ...lifecycle, next };
};

export const isVerificationDue = (lifecycle: CertificateLifecycle | undefined, now = Date.now()) =>
	!lifecycle?.lastVerifiedAt ||
	lifecycle.status !== "OPERATIONAL" ||
	!lifecycle.nextVerificationAt ||
	lifecycle.nextVerificationAt <= now ||
	now - lifecycle.lastVerifiedAt >= verificationIntervalMs();
