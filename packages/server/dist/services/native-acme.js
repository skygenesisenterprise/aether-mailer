import { createHash } from "node:crypto";
import * as acme from "acme-client";
import { eq } from "drizzle-orm";
import { db, certificates, domains } from "../db/index.js";
import { hostnameMatchesCertificate, validateCertificate, verifyChain } from "../utils/tls/certificate.js";
import { degradedRetryMs, isVerificationDue, nextSchedule, normalizeLifecycle, verificationIntervalMs, } from "../utils/tls/lifecycle.js";
import { probeTlsEndpoint } from "../utils/tls/runtime-probe.js";
import { sleep } from "../utils/process/execAsync.js";
import { completeOrder, retryPolicy } from "../utils/tls/order.js";
import { acquireLease, assertLeaseOwnership, checkpoint, releaseLease, renewLease, saveCheckpoint, } from "./acme-state.js";
import { createCertificate, createCertificateFiles, updateCertificate } from "./certificate.js";
import { challengeAdapter, challengeTarget, cleanupReceipts } from "./dns-challenge.js";
import { buildTlsVerificationContext } from "./tls-verification.js";
import { domainTarget, effectiveEmail, nativeRoutes, traefikOwns } from "./tls-plan.js";
const directory = () => process.env.AETHER_MAILER_ACME_STAGING === "true" ? acme.directory.letsencrypt.staging : acme.directory.letsencrypt.production;
const hash = (...fields) => createHash("sha256").update(JSON.stringify(fields)).digest("hex");
const key = (p) => hash(directory(), p.organizationId, p.serverId, p.hostname);
export const nativeStatus = (p) => checkpoint(`status:${key(p)}`);
const toLegacy = (lifecycle) => {
    const scheduled = nextSchedule(lifecycle);
    return {
        ...scheduled,
        code: scheduled.failureCode ?? undefined,
        verifiedAt: scheduled.lastVerifiedAt ?? undefined,
        failures: scheduled.failureCount,
    };
};
const saveLifecycle = async (plan, lifecycle) => {
    const next = toLegacy(lifecycle);
    await saveCheckpoint(`status:${key(plan)}`, next);
    return next;
};
/**
 * A wildcard certificate has no single endpoint to handshake with. Use an
 * already-enabled concrete domain covered by the same wildcard and owned by
 * the same project/server; never invent a public hostname for an app.
 */
async function probeHostname(plan) {
    if (!plan.hostname.startsWith("*."))
        return plan.hostname;
    const rows = await db.query.domains.findMany({ where: eq(domains.enabled, true),
        columns: { host: true, applicationId: true, composeId: true, previewDeploymentId: true } });
    for (const row of rows) {
        const host = row.host?.trim().toLowerCase().replace(/\.$/, "");
        if (!host || host.startsWith("*.") || !hostnameMatchesCertificate(host, plan.hostname))
            continue;
        const target = await domainTarget(row);
        if (target.organizationId === plan.organizationId && target.serverId === plan.serverId)
            return host;
    }
    return null;
}
/**
 * A certificate is not usable until Traefik is observed serving that exact
 * leaf through an authorized ingress endpoint. File writes and DB rows only
 * prove deployment intent. The verification context separates private DNS
 * resolution from certificate trust: a publicly trusted certificate remains
 * valid over a private ingress address.
 */
async function verifyDeployment(plan, certificatePem, staging, attempts = 3) {
    const hostname = await probeHostname(plan);
    if (!hostname)
        return { status: "VERIFYING", code: "WILDCARD_PROBE_HOST_REQUIRED" };
    const context = await buildTlsVerificationContext({
        hostname,
        organizationId: plan.organizationId,
        serverId: plan.serverId,
        // A public Let's Encrypt certificate must never inherit a global custom
        // CA trust policy configured for another private service.
        trustPolicy: staging ? "acme-staging" : "public-ca",
    });
    let lastCode = "CERTIFICATE_NOT_SERVED";
    for (let attempt = 0; attempt < attempts; attempt++) {
        const probe = await probeTlsEndpoint({
            hostname,
            serverId: plan.serverId,
            verificationContext: context,
            expectedCertificatePem: certificatePem,
            timeoutMs: 5000,
        });
        if (probe.ok && probe.certificate) {
            return {
                status: "active",
                verifiedAt: Date.now(),
                fingerprint: probe.certificate.fingerprint,
                trusted: probe.trust.trusted,
                stagingAccepted: probe.trust.stagingAccepted,
                address: probe.address,
            };
        }
        lastCode = probe.issues[0] ?? "CERTIFICATE_NOT_SERVED";
        if (attempt < attempts - 1)
            await sleep(1000);
    }
    return { status: "VERIFYING", code: lastCode };
}
/**
 * Self-healing: when a valid certificate exists in PostgreSQL but Traefik is
 * not serving it (missing file, bad permissions, lost after restore, stale
 * config), redeploy the existing material first. Never reissue a valid
 * certificate just because it was not loaded.
 */
const RECOVERABLE_DEPLOYMENT_CODES = new Set([
    "CERTIFICATE_NOT_SERVED",
    "CERTIFICATE_FINGERPRINT_MISMATCH",
    "TRAEFIK_DEFAULT_CERT",
    "DEFAULT_CERTIFICATE_SERVED",
    "NO_PEER_CERTIFICATE",
    "CERTIFICATE_MISSING",
    "CERTIFICATE_CONFIG_MISSING",
    "CERTIFICATE_PERMISSION_ERROR",
]);
const MAX_DEPLOYMENT_RECOVERY_ATTEMPTS = 5;
async function recoverDeployment(plan, certificateId, staging, assertOwned) {
    try {
        await assertOwned();
        const cert = await db.query.certificates.findFirst({ where: eq(certificates.certificateId, certificateId) });
        if (!cert || cert.organizationId !== plan.organizationId || cert.serverId !== plan.serverId) {
            return { status: "VERIFYING", code: "CERTIFICATE_OWNERSHIP_CONFLICT" };
        }
        const validation = validateCertificate(cert.certificateData, cert.privateKey, { requiredHostnames: [plan.hostname] });
        if (!validation.valid || (!staging && !verifyChain(cert.certificateData, true))) {
            return { status: "VERIFYING", code: "CERTIFICATE_MATERIAL_INVALID" };
        }
        // Re-deploy the same leaf/key as a new immutable generation. Traefik
        // observes the switched certificate.yml without a new ACME order.
        await assertOwned();
        await createCertificateFiles(cert);
        const verification = await verifyDeployment(plan, cert.certificateData, staging, 3);
        return verification;
    }
    catch {
        return { status: "VERIFYING", code: "CERTIFICATE_REDEPLOY_FAILED" };
    }
}
async function account(plan) {
    const email = await effectiveEmail(plan.serverId);
    const accountHash = hash(directory(), plan.organizationId, plan.serverId);
    const id = `account:${accountHash}`;
    const lockId = `account:${accountHash}`;
    let lease = null;
    const deadline = Date.now() + 30000;
    while (!(lease = await acquireLease(lockId, 60000))) {
        if (Date.now() >= deadline)
            throw new Error("ACME_ACCOUNT_BUSY");
        await sleep(500);
    }
    try {
        let saved = await checkpoint(id);
        if (!saved) {
            saved = { accountKey: (await acme.crypto.createPrivateKey()).toString(), email };
            await saveCheckpoint(id, saved);
        }
        const client = new acme.Client({ directoryUrl: directory(), accountKey: saved.accountKey, accountUrl: saved.accountUrl, backoffAttempts: 8, backoffMax: 15000 });
        const contact = [`mailto:${email}`];
        if (!saved.accountUrl) {
            await client.createAccount({ termsOfServiceAgreed: true, contact });
            await saveCheckpoint(id, { ...saved, email, accountUrl: client.getAccountUrl() });
        }
        else if (saved.email !== email) {
            await client.updateAccount({ contact });
            await saveCheckpoint(id, { ...saved, email });
        }
        return client;
    }
    finally {
        await releaseLease(lockId, lease.ownerToken).catch(() => undefined);
    }
}
export async function revokeNativeCertificate(plan) {
    const cert = await db.query.certificates.findFirst({ where: eq(certificates.certificatePath, `native-${key(plan)}`) });
    if (!cert || cert.organizationId !== plan.organizationId || cert.serverId !== plan.serverId)
        throw new Error("CERTIFICATE_OWNERSHIP_CONFLICT");
    await (await account(plan)).revokeCertificate(cert.certificateData.split("-----END CERTIFICATE-----")[0] + "-----END CERTIFICATE-----");
    await saveCheckpoint(`status:${key(plan)}`, { ...normalizeLifecycle(await checkpoint(`status:${key(plan)}`)), status: "FAILED", failureCode: "CERTIFICATE_REVOKED", next: Number.MAX_SAFE_INTEGER, nextVerificationAt: null, nextRenewalAt: null });
}
async function reconcile(plan, assertOwned = async () => undefined) {
    await assertOwned();
    const id = key(plan);
    const path = `native-${id}`;
    const orderId = `order:${id}`;
    const { hostname, serverId, organizationId } = plan;
    const staging = directory() === acme.directory.letsencrypt.staging;
    const stored = normalizeLifecycle(await checkpoint(`status:${id}`));
    const now = Date.now();
    const rows = await db.query.certificates.findMany({ columns: { certificateId: true, serverId: true, organizationId: true, certificatePath: true, certificateData: true, notAfter: true, notBefore: true, subjectAltNames: true } });
    const existing = rows.find(c => c.certificatePath === path);
    const covering = rows.filter(c => c.serverId === serverId && c.subjectAltNames?.some(n => hostnameMatchesCertificate(hostname, n)));
    if (covering.some(c => c.organizationId !== organizationId))
        throw new Error("CERTIFICATE_OWNERSHIP_CONFLICT");
    const active = existing ?? covering.find(c => c.notAfter && c.notAfter.getTime() > now && verifyChain(c.certificateData, true));
    if (active?.notAfter && active.notBefore) {
        const expires = active.notAfter.getTime();
        const renew = expires - Math.min(30 * 86400000, (expires - active.notBefore.getTime()) / 3);
        if (renew > now || (!existing && expires > now)) {
            await saveCheckpoint(orderId);
            const renewalAt = existing ? renew : Math.min(expires, now + 3600000);
            if (!isVerificationDue(stored, now)) {
                return saveLifecycle(plan, {
                    ...stored,
                    status: "OPERATIONAL",
                    certificateId: active.certificateId,
                    nextRenewalAt: renewalAt,
                    nextVerificationAt: stored.nextVerificationAt ?? now + verificationIntervalMs(),
                });
            }
            await saveLifecycle(plan, { ...stored, status: "VERIFYING", certificateId: active.certificateId, nextRenewalAt: renewalAt });
            let verification = await verifyDeployment(plan, active.certificateData, staging);
            let recoveryAttempts = stored.recoveryAttempts ?? 0;
            if (verification.status !== "active") {
                const failureCode = verification.code ?? "CERTIFICATE_NOT_SERVED";
                const recoverable = RECOVERABLE_DEPLOYMENT_CODES.has(failureCode);
                if (recoverable && recoveryAttempts < MAX_DEPLOYMENT_RECOVERY_ATTEMPTS) {
                    recoveryAttempts++;
                    verification = await recoverDeployment(plan, active.certificateId, staging, assertOwned);
                }
            }
            await assertOwned();
            if (verification.status === "active") {
                return saveLifecycle(plan, {
                    ...stored,
                    status: "OPERATIONAL",
                    certificateId: active.certificateId,
                    fingerprint: verification.fingerprint ?? stored.fingerprint,
                    lastDeployedAt: recoveryAttempts > 0 ? Date.now() : stored.lastDeployedAt,
                    lastVerifiedAt: verification.verifiedAt,
                    nextVerificationAt: Date.now() + verificationIntervalMs(),
                    nextRenewalAt: renewalAt,
                    failureCode: null,
                    failureCount: 0,
                    recoveryAttempts,
                });
            }
            return saveLifecycle(plan, {
                ...stored,
                status: "DEGRADED",
                certificateId: active.certificateId,
                nextVerificationAt: Date.now() + degradedRetryMs(),
                nextRenewalAt: renewalAt,
                failureCode: verification.code ?? "CERTIFICATE_NOT_SERVED",
                failureCount: stored.failureCount + 1,
                recoveryAttempts,
            });
        }
    }
    if (await traefikOwns(serverId, hostname))
        throw new Error("CERTIFICATE_OWNERSHIP_CONFLICT");
    await challengeTarget(organizationId, hostname);
    const client = await account(plan);
    const order = await checkpoint(orderId);
    if (!order) {
        const quotaId = `quota:${hash(directory(), organizationId)}`;
        const recent = (await checkpoint(quotaId) ?? []).filter(t => t > now - 3600000);
        if (recent.length >= 20)
            throw new Error("ACME_RATE_LIMITED");
        await saveCheckpoint(quotaId, [...recent, now]);
    }
    await saveLifecycle(plan, { ...stored, status: "ISSUING", nextRenewalAt: stored.nextRenewalAt, nextVerificationAt: stored.nextVerificationAt });
    await assertOwned();
    const material = await completeOrder(client, [hostname], challengeAdapter(organizationId), order, p => saveCheckpoint(orderId, p));
    const validation = validateCertificate(material.certificateData, material.privateKey, { requiredHostnames: [hostname] });
    if (validation.missingHostnames.length)
        throw new Error("CERTIFICATE_HOSTNAME_MISMATCH");
    if (!validation.valid || !verifyChain(material.certificateData, !staging))
        throw new Error("CERTIFICATE_NOT_TRUSTED");
    if (staging) {
        await saveLifecycle(plan, { ...stored, status: "STAGING_VALIDATED", lastIssuedAt: Date.now(), nextRenewalAt: Date.now() + 86400000, nextVerificationAt: Date.now() + 86400000, failureCode: null, failureCount: 0 });
        await saveCheckpoint(orderId);
        return toLegacy({ ...stored, status: "STAGING_VALIDATED", next: Date.now() + 86400000, nextRenewalAt: Date.now() + 86400000, nextVerificationAt: Date.now() + 86400000 });
    }
    if (!(await nativeRoutes()).some(p => key(p) === id)) {
        await saveCheckpoint(orderId);
        await saveLifecycle(plan, { ...stored, status: "PENDING", next: 0 });
        return toLegacy({ ...stored, status: "PENDING", next: 0 });
    }
    await assertOwned();
    await saveLifecycle(plan, { ...stored, status: "DEPLOYING" });
    let deployed;
    try {
        await assertOwned();
        if (existing)
            deployed = await updateCertificate(existing.certificateId, material);
        else
            deployed = await createCertificate({ ...material, name: hostname, serverId: serverId ?? undefined, autoRenew: true, certificatePath: path }, organizationId);
    }
    catch {
        throw new Error("TRAEFIK_CONFIGURATION_FAILED");
    }
    await assertOwned();
    await saveLifecycle(plan, { ...stored, status: "DEPLOYED", certificateId: deployed?.certificateId ?? existing?.certificateId ?? null, lastIssuedAt: Date.now(), lastDeployedAt: Date.now() });
    const verification = await verifyDeployment(plan, material.certificateData, staging);
    await saveCheckpoint(orderId);
    if (verification.status !== "active") {
        return saveLifecycle(plan, {
            ...stored,
            status: "DEGRADED",
            certificateId: deployed?.certificateId ?? existing?.certificateId ?? null,
            lastIssuedAt: Date.now(),
            lastDeployedAt: Date.now(),
            nextVerificationAt: Date.now() + degradedRetryMs(),
            nextRenewalAt: Date.now() + 86400000,
            failureCode: verification.code ?? "CERTIFICATE_NOT_SERVED",
            failureCount: stored.failureCount + 1,
        });
    }
    return saveLifecycle(plan, {
        ...stored,
        status: "OPERATIONAL",
        certificateId: deployed?.certificateId ?? existing?.certificateId ?? null,
        fingerprint: verification.fingerprint ?? null,
        lastIssuedAt: Date.now(),
        lastDeployedAt: Date.now(),
        lastVerifiedAt: verification.verifiedAt,
        nextVerificationAt: Date.now() + verificationIntervalMs(),
        nextRenewalAt: Date.now() + 30 * 86400000,
        failureCode: null,
        failureCount: 0,
    });
}
/**
 * Per-plan scheduler. Each plan has its own cross-replica lease, so one slow
 * or unavailable DNS provider cannot block unrelated organizations. Cleanup
 * receipts are retried independently before the tick.
 */
export async function reconcileCertificates() {
    try {
        await cleanupReceipts();
    }
    catch (error) {
        console.warn("Native ACME cleanup", error instanceof Error ? error.message : "failed");
    }
    let plans = [];
    try {
        plans = await nativeRoutes();
    }
    catch (error) {
        console.warn("Native ACME route reconciliation failed", error instanceof Error ? error.message : "unknown");
        return;
    }
    // Renewal priority: due/retrying plans first, then earliest next wake-up.
    const priorities = await Promise.all(plans.map(async (plan) => ({ plan, state: normalizeLifecycle(await checkpoint(`status:${key(plan)}`)) })));
    priorities.sort((a, b) => (a.state.next || 0) - (b.state.next || 0));
    for (const { plan } of priorities) {
        const id = key(plan);
        const leaseId = `plan:${id}`;
        const leaseTtl = 10 * 60 * 1000;
        const lease = await acquireLease(leaseId, leaseTtl).catch(() => null);
        if (!lease)
            continue;
        let leaseLost = false;
        const heartbeat = setInterval(() => {
            void renewLease(leaseId, lease.ownerToken, leaseTtl).then(owned => {
                if (!owned)
                    leaseLost = true;
            }).catch(() => { });
        }, Math.max(1000, Math.floor(leaseTtl / 3)));
        heartbeat.unref?.();
        const assertOwned = async () => {
            if (leaseLost || !(await assertLeaseOwnership(leaseId, lease.ownerToken))) {
                leaseLost = true;
                throw new Error("ACME_LEASE_LOST");
            }
        };
        const statusId = `status:${id}`;
        let state;
        // acme-client otherwise sleeps inside its transport for Retry-After.
        // Hand that response to the durable scheduler before losing headers.
        const request = acme.axios.interceptors.request.use(config => {
            Object.assign(config, { retryAttempt: 100 });
            config.timeout = 15000;
            return config;
        });
        const response = acme.axios.interceptors.response.use(result => {
            if (result.status === 429 || (result.status === 503 && result.headers["retry-after"])) {
                throw Object.assign(new Error("ACME_RATE_LIMITED"), { response: { status: result.status, headers: { "retry-after": result.headers["retry-after"] } } });
            }
            return result;
        });
        const cooldown = `cooldown:${hash(directory(), plan.organizationId, plan.serverId)}`;
        try {
            state = normalizeLifecycle(await checkpoint(statusId));
            if (state && state.next > Date.now() && state.status !== "DEGRADED")
                continue;
            if (state.status === "DEGRADED" && state.nextVerificationAt && state.nextVerificationAt > Date.now())
                continue;
            const until = await checkpoint(cooldown);
            if (until && until > Date.now()) {
                await saveCheckpoint(statusId, { ...state, status: "DEGRADED", failureCode: "ACME_RATE_LIMITED", next: until, nextVerificationAt: until });
                continue;
            }
            await reconcile(plan, assertOwned);
        }
        catch (error) {
            if (leaseLost) {
                console.warn("Native ACME", id, "ACME_LEASE_LOST");
                continue;
            }
            const failures = state?.failureCount ?? state?.failures ?? 0;
            const failure = retryPolicy(error, failures);
            if (failure.code === "ACME_RATE_LIMITED")
                await saveCheckpoint(cooldown, failure.next);
            await saveCheckpoint(statusId, {
                ...state ?? normalizeLifecycle(undefined),
                status: "FAILED",
                failureCode: failure.code,
                failureCount: failures + 1,
                code: failure.code,
                failures: failures + 1,
                next: failure.next,
                nextVerificationAt: failure.next,
            });
            console.warn("Native ACME", id, failure.code);
        }
        finally {
            acme.axios.interceptors.request.eject(request);
            acme.axios.interceptors.response.eject(response);
            clearInterval(heartbeat);
            if (!leaseLost)
                await releaseLease(leaseId, lease.ownerToken).catch(() => undefined);
        }
    }
}
