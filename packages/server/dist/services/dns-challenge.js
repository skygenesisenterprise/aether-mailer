import { createHash } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { getDnsClient } from "../utils/dns/index.js";
import { discoverChallenge, publicResolver, resolveAddresses } from "../utils/dns/resolution.js";
import { waitForTxt } from "../utils/tls/order.js";
import { findDnsProviderInOrganization, findDnsProvidersByOrganizationId } from "./dns-provider.js";
import { checkpoint, listCheckpointIds, saveCheckpoint } from "./acme-state.js";
import { findServerById } from "./server.js";
export const challengeReceiptId = (params) => `challenge:${createHash("sha256").update(JSON.stringify([params.organizationId, params.name, params.value])).digest("hex")}`;
export async function challengeTarget(organizationId, hostname) {
    const found = await discoverChallenge(publicResolver(), hostname);
    const { name, zone, ns } = found;
    for (const provider of await findDnsProvidersByOrganizationId(organizationId)) {
        const client = getDnsClient(provider.providerType);
        if (!client.appendTxt || provider.config.providerType !== provider.providerType)
            continue;
        if (provider.config.providerType === "bind" && (await findServerById(provider.config.serverId)).organizationId !== organizationId)
            continue;
        const zones = await client.listZones(provider.config).catch(() => []);
        const match = zones.find(z => z.name.toLowerCase().replace(/\.$/, "") === zone);
        if (match)
            return { provider, client, zoneId: match.id, name, ns };
    }
    throw new Error("DNS_CHALLENGE_PROVIDER_REQUIRED");
}
/** Prefer delegated authoritative nameservers for propagation checks. */
async function authoritativeResolver(ns) {
    try {
        const addresses = [];
        for (const host of ns.slice(0, 4)) {
            const resolved = await resolveAddresses(publicResolver(), host.replace(/\.$/, ""));
            addresses.push(...resolved.addresses);
        }
        if (!addresses.length)
            return undefined;
        const instance = new Resolver({ timeout: 1500, tries: 2 });
        instance.setServers([...new Set(addresses)]);
        return instance;
    }
    catch {
        return undefined;
    }
}
export async function cleanupReceiptById(receiptId, options = {}) {
    const receipt = await checkpoint(receiptId);
    if (!receipt)
        return true;
    if (!options.force && receipt.activeUntil && receipt.activeUntil > Date.now())
        return true;
    const { providerId, organizationId, zoneId, name, value, recordId } = receipt;
    const { config, providerType } = await findDnsProviderInOrganization(providerId, organizationId);
    const client = getDnsClient(providerType);
    if (!client.appendTxt || providerType !== receipt.providerType || config.providerType !== providerType ||
        (config.providerType === "bind" && (await findServerById(config.serverId)).organizationId !== organizationId)) {
        throw new Error("DNS_CHALLENGE_CLEANUP_FAILED");
    }
    if (client.removeTxtValue) {
        await client.removeTxtValue(config, zoneId, name, value);
        await saveCheckpoint(receiptId);
        return true;
    }
    const records = await client.listRecords(config, zoneId);
    const owned = records.find(r => (!recordId || r.id === recordId) && r.type === "TXT" &&
        r.name.toLowerCase().replace(/\.$/, "") === name && r.content.replace(/^"|"$/g, "") === value);
    if (owned)
        await client.deleteRecord(config, zoneId, owned.id);
    await saveCheckpoint(receiptId);
    return true;
}
/**
 * Cleanup every durable receipt independently. A failing provider for one
 * organization keeps its own receipt for retry and never blocks others.
 */
export async function cleanupReceipts() {
    const ids = await listCheckpointIds("challenge:");
    let cleaned = 0, failed = 0;
    for (const id of ids) {
        try {
            await cleanupReceiptById(id, { force: false });
            cleaned++;
        }
        catch {
            failed++;
        }
    }
    return { cleaned, failed };
}
/** Backward-compatible single-receipt cleanup entry point. */
export async function cleanupReceipt() {
    const result = await cleanupReceipts();
    if (result.failed)
        throw new Error("DNS_CHALLENGE_CLEANUP_FAILED");
}
export function challengeAdapter(organizationId) {
    return {
        async presentChallenge(host, value) {
            const { provider, client, zoneId, name, ns } = await challengeTarget(organizationId, host);
            const receiptId = challengeReceiptId({ organizationId, name, value });
            // Journal before the external write. A timeout can mean the provider
            // committed the record but never returned its ID. Never adopt a value
            // already present before this operation.
            const records = client.removeTxtValue ? await publicResolver().resolveTxt(name).catch(e => {
                if (e.code !== "ENODATA" && e.code !== "ENOTFOUND")
                    throw e;
                return [];
            }).then(records => records.map(parts => parts.join(""))) :
                (await client.listRecords(provider.config, zoneId)).filter(r => r.type === "TXT" && r.name.toLowerCase().replace(/\.$/, "") === name).map(r => r.content.replace(/^"|"$/g, ""));
            if (records.includes(value)) {
                await waitForTxt(publicResolver(), name, value, 24, [await authoritativeResolver(ns)].filter(Boolean));
                return;
            }
            const activeUntil = Date.now() + 15 * 60 * 1000;
            const receipt = { organizationId, providerType: provider.providerType, providerId: provider.dnsProviderId, zoneId, name, host, value, activeUntil };
            await saveCheckpoint(receiptId, receipt);
            try {
                const recordId = await client.appendTxt(provider.config, zoneId, name, value);
                await saveCheckpoint(receiptId, { ...receipt, recordId });
                const authoritative = await authoritativeResolver(ns);
                await waitForTxt(publicResolver(), name, value, 24, authoritative ? [authoritative] : []);
            }
            catch (error) {
                await saveCheckpoint(receiptId, { ...receipt, activeUntil: 0 });
                throw error;
            }
        },
        async cleanupChallenge(host, value) {
            // Find this challenge's durable receipt by its stored host/name/value.
            // Cleanup must keep working after a route is deleted or DNS changes,
            // without re-running provider discovery.
            const ids = await listCheckpointIds("challenge:");
            let matched = false;
            let lastError;
            for (const id of ids) {
                const receipt = await checkpoint(id).catch(() => undefined);
                if (!receipt)
                    continue;
                if (receipt.organizationId !== organizationId || receipt.value !== value)
                    continue;
                if (receipt.host !== host && receipt.name !== host)
                    continue;
                matched = true;
                try {
                    await cleanupReceiptById(id, { force: true });
                }
                catch (error) {
                    lastError = error;
                }
            }
            // Legacy deterministic id fallback for pre-existing receipts.
            if (!matched) {
                for (const id of new Set([
                    challengeReceiptId({ organizationId, name: host, value }),
                    challengeReceiptId({ organizationId, name: `_acme-challenge.${host.replace(/^\*\./, "")}`, value }),
                ])) {
                    try {
                        await cleanupReceiptById(id, { force: true });
                    }
                    catch (error) {
                        lastError = error;
                    }
                }
            }
            if (lastError)
                throw lastError;
        },
    };
}
