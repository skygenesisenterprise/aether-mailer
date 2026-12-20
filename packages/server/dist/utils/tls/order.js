import * as acme from "acme-client";
import { setTimeout as delay } from "node:timers/promises";
export async function waitForTxt(resolver, name, value, attempts = 24, additional = []) {
    // Check public recursive view and delegated authoritative nameservers. The
    // authoritative answer is the strongest signal for the challenge zone.
    const resolvers = [resolver, ...additional];
    for (let i = 0; i < attempts; i++) {
        if (i)
            await delay(5000);
        for (const r of resolvers) {
            const records = await r.resolveTxt(name).catch(() => []);
            if (records.some(chunks => chunks.join("") === value))
                return;
        }
    }
    throw new Error("DNS_CHALLENGE_PROPAGATION_FAILED");
}
// Persist the order URL and CSR together. Resume the same order after a restart,
// including the window between CA finalization and local certificate deployment.
export async function completeOrder(client, names, adapter, pending, save) {
    if (!pending) {
        const [key, csr] = await acme.crypto.createCsr({ commonName: names[0], altNames: names });
        const order = await client.createOrder({ identifiers: names.map(value => ({ type: "dns", value })) });
        pending = { privateKey: key.toString(), csr: csr.toString(), order };
        await save(pending);
    }
    let order = await client.getOrder(pending.order);
    if (order.status === "invalid" || (order.expires && Date.parse(order.expires) <= Date.now())) {
        await save();
        throw new Error("ACME_AUTHORIZATION_FAILED");
    }
    if (order.status === "pending") {
        for (const auth of await client.getAuthorizations(order)) {
            if (auth.status === "valid")
                continue;
            const name = auth.identifier.value;
            const challenge = auth.challenges.find(c => c.type === "dns-01");
            if (!challenge || !names.some(n => n.replace(/^\*\./, "") === name))
                throw new Error("ACME_AUTHORIZATION_FAILED");
            const value = await client.getChallengeKeyAuthorization(challenge);
            try {
                await adapter.presentChallenge(name, value);
                await client.completeChallenge(challenge);
                await client.waitForValidStatus(challenge);
            }
            finally {
                // A provider cleanup failure leaves its durable receipt for the
                // isolated scheduler retry and must not block this order.
                try {
                    await adapter.cleanupChallenge(name, value);
                }
                catch { /* receipt retained */ }
            }
        }
        order = await client.getOrder(order);
    }
    if (order.status === "ready")
        order = await client.finalizeOrder(order, pending.csr);
    if (order.status !== "valid")
        order = await client.waitForValidStatus(order);
    return { privateKey: pending.privateKey, certificateData: await client.getCertificate(order) };
}
export function retryPolicy(error, failures, now = Date.now()) {
    const err = error;
    const limited = err?.response?.status === 429 || /rate.?limit|too many|429/i.test(err?.message ?? "");
    const header = err?.response?.headers?.["retry-after"];
    const retryAt = header ? (/^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header)) : 0;
    const code = limited ? "ACME_RATE_LIMITED" : /^(DNS_CHALLENGE_(PROPAGATION_FAILED|PROVIDER_REQUIRED|CLEANUP_FAILED)|CERTIFICATE_(NOT_TRUSTED|HOSTNAME_MISMATCH|OWNERSHIP_CONFLICT)|TRAEFIK_CONFIGURATION_FAILED|ACME_EMAIL_CONFIGURATION_MISMATCH|DNS_LOOKUP_FAILED|NO_AUTHORIZED_INGRESS_ENDPOINT)$/.test(err?.message ?? "") ? err.message : "ACME_AUTHORIZATION_FAILED";
    const base = Math.min(86400000, (limited ? 3600000 : 60000) * 2 ** Math.min(failures, 12));
    // Exponential backoff with bounded jitter so replicas do not retry in lockstep.
    const jitter = Math.floor(base * 0.1 * ((failures * 2654435761) % 1000) / 1000);
    return { code, next: Math.max(retryAt || 0, now + base + jitter) };
}
