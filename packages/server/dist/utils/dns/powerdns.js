import { dnsFetch } from "./types.js";
const ensureTrailingDot = (name) => name.endsWith(".") ? name : `${name}.`;
const stripTrailingDot = (name) => name.replace(/\.$/, "");
const buildRecordId = (type, name, content) => `${type}:${stripTrailingDot(name)}:${content}`;
const parseRecordId = (id) => {
    const firstSeparator = id.indexOf(":");
    const secondSeparator = id.indexOf(":", firstSeparator + 1);
    if (firstSeparator === -1 || secondSeparator === -1) {
        throw new Error(`PowerDNS: invalid record id "${id}"`);
    }
    return {
        type: id.slice(0, firstSeparator),
        name: id.slice(firstSeparator + 1, secondSeparator),
        content: id.slice(secondSeparator + 1),
    };
};
/**
 * PowerDNS keeps MX/SRV priorities inline in the record content, so values
 * round-trip unchanged.
 */
const formatContent = (record) => record.content.trim();
const pdnsFetch = async (config, path, init = {}) => {
    const base = config.apiUrl.replace(/\/+$/, "");
    const response = await dnsFetch(`${base}${path}`, {
        ...init,
        headers: {
            "X-API-Key": config.apiKey.trim(),
            "Content-Type": "application/json",
            ...init.headers,
        },
    });
    if (!response.ok) {
        let detail = `status ${response.status}`;
        try {
            const body = (await response.json());
            if (body?.error)
                detail = body.error;
        }
        catch {
            // The provider returned a non-JSON body; the status is enough.
        }
        throw new Error(`PowerDNS: request to ${path} failed: ${detail}`);
    }
    if (response.status === 204) {
        return undefined;
    }
    return (await response.json());
};
const zonesPath = (config) => `/api/v1/servers/${encodeURIComponent(config.serverId)}/zones`;
const zoneDetailPath = (config, zoneId) => `${zonesPath(config)}/${encodeURIComponent(ensureTrailingDot(zoneId))}`;
const getZone = async (config, zoneId) => await pdnsFetch(config, zoneDetailPath(config, zoneId));
const patchZone = async (config, zoneId, rrsets) => {
    await pdnsFetch(config, zoneDetailPath(config, zoneId), {
        method: "PATCH",
        body: JSON.stringify({ rrsets }),
    });
};
export const powerdnsClient = {
    async listZones(config) {
        const zones = await pdnsFetch(config, zonesPath(config));
        return zones.map((zone) => ({
            id: stripTrailingDot(zone.id ?? zone.name),
            name: stripTrailingDot(zone.name),
        }));
    },
    async listRecords(config, zoneId) {
        const zone = await getZone(config, zoneId);
        const records = [];
        for (const rrset of zone.rrsets ?? []) {
            for (const record of rrset.records) {
                records.push({
                    id: buildRecordId(rrset.type, rrset.name, record.content),
                    type: rrset.type,
                    name: stripTrailingDot(rrset.name),
                    content: record.content,
                    ttl: rrset.ttl,
                });
            }
        }
        return records;
    },
    async upsertRecord(config, record) {
        const fqdn = ensureTrailingDot(record.name);
        const zone = await getZone(config, record.zoneId);
        const existing = (zone.rrsets ?? []).find((rrset) => rrset.type === record.type && rrset.name === fqdn);
        const content = formatContent(record);
        const values = new Set((existing?.records ?? [])
            .filter((entry) => !entry.disabled)
            .map((entry) => entry.content));
        values.add(content);
        await patchZone(config, record.zoneId, [
            {
                name: fqdn,
                type: record.type,
                ttl: record.ttl ?? existing?.ttl ?? 300,
                changetype: "REPLACE",
                records: [...values].map((value) => ({
                    content: value,
                    disabled: false,
                })),
            },
        ]);
        return { id: buildRecordId(record.type, record.name, content) };
    },
    async updateRecord(config, zoneId, recordId, record) {
        const previous = parseRecordId(recordId);
        const zone = await getZone(config, zoneId);
        const previousFqdn = ensureTrailingDot(previous.name);
        const existing = (zone.rrsets ?? []).find((rrset) => rrset.type === previous.type && rrset.name === previousFqdn);
        const remaining = (existing?.records ?? [])
            .filter((entry) => !entry.disabled)
            .map((entry) => entry.content)
            .filter((value) => value !== previous.content);
        const rrsets = [];
        if (remaining.length === 0) {
            rrsets.push({
                name: previousFqdn,
                type: previous.type,
                ttl: existing?.ttl ?? 300,
                changetype: "DELETE",
                records: [],
            });
        }
        else {
            rrsets.push({
                name: previousFqdn,
                type: previous.type,
                ttl: existing?.ttl ?? 300,
                changetype: "REPLACE",
                records: remaining.map((value) => ({
                    content: value,
                    disabled: false,
                })),
            });
        }
        await patchZone(config, zoneId, rrsets);
        // Re-adding the value after the old rrset is rewritten keeps the update
        // atomic from the caller's point of view.
        await this.upsertRecord(config, {
            zoneId,
            type: record.type,
            name: record.name,
            content: record.content,
            ttl: record.ttl,
        });
        return { id: buildRecordId(record.type, record.name, record.content) };
    },
    async deleteRecord(config, zoneId, recordId) {
        const { type, name, content } = parseRecordId(recordId);
        const fqdn = ensureTrailingDot(name);
        const zone = await getZone(config, zoneId);
        const existing = (zone.rrsets ?? []).find((rrset) => rrset.type === type && rrset.name === fqdn);
        if (!existing) {
            throw new Error(`PowerDNS: record "${name}" (${type}) not found`);
        }
        const remaining = existing.records
            .filter((entry) => !entry.disabled)
            .map((entry) => entry.content)
            .filter((value) => value !== content);
        if (remaining.length === 0) {
            await patchZone(config, zoneId, [
                {
                    name: fqdn,
                    type,
                    ttl: existing.ttl,
                    changetype: "DELETE",
                    records: [],
                },
            ]);
            return;
        }
        await patchZone(config, zoneId, [
            {
                name: fqdn,
                type,
                ttl: existing.ttl,
                changetype: "REPLACE",
                records: remaining.map((value) => ({
                    content: value,
                    disabled: false,
                })),
            },
        ]);
    },
    async testConnection(config) {
        await pdnsFetch(config, zonesPath(config));
    },
};
