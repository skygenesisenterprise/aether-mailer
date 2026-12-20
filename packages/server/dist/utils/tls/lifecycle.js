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
export const emptyLifecycle = () => ({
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
export const normalizeLifecycle = (raw) => {
    const base = emptyLifecycle();
    if (!raw)
        return base;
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
export const nextSchedule = (lifecycle, now = Date.now()) => {
    const candidates = [lifecycle.nextRenewalAt, lifecycle.nextVerificationAt].filter((value) => typeof value === "number" && value > 0);
    const next = candidates.length ? Math.min(...candidates) : now + verificationIntervalMs();
    return { ...lifecycle, next };
};
export const isVerificationDue = (lifecycle, now = Date.now()) => !lifecycle?.lastVerifiedAt ||
    lifecycle.status !== "OPERATIONAL" ||
    !lifecycle.nextVerificationAt ||
    lifecycle.nextVerificationAt <= now ||
    now - lifecycle.lastVerifiedAt >= verificationIntervalMs();
