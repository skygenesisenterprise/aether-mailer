import { createDnsHttp, parsePriorityValue, stripTrailingDot, toSubdomain, } from "../http.js";
const API = "https://api.linode.com/v4";
const client = (config) => createDnsHttp("Linode", {
    baseUrl: API,
    headers: { Authorization: `Bearer ${config.apiToken.trim()}` },
});
const toContent = (record) => record.type === "MX"
    ? `${record.priority ?? 10} ${record.target}`
    : record.target;
const toPayload = (record, zone) => {
    const base = {
        type: record.type,
        name: toSubdomain(record.name, zone),
        ttl_sec: record.ttl ?? 300,
    };
    const value = record.content.trim();
    if (record.type === "MX") {
        const { priority, value: target } = parsePriorityValue(value, 10);
        return { ...base, target, priority };
    }
    return { ...base, target: value };
};
export const linodeClient = {
    async listZones(config) {
        const result = await client(config).get("/domains?page_size=500");
        return (result.data ?? []).map((domain) => ({
            id: String(domain.id),
            name: stripTrailingDot(domain.domain),
        }));
    },
    async listRecords(config, zoneId) {
        const result = await client(config).get(`/domains/${encodeURIComponent(zoneId)}/records?page_size=500`);
        return (result.data ?? []).map((record) => ({
            id: String(record.id),
            type: record.type,
            name: record.name || zoneId,
            content: toContent(record),
            ttl: record.ttl_sec,
        }));
    },
    async upsertRecord(config, record) {
        const zone = await client(config).get(`/domains/${encodeURIComponent(record.zoneId)}`);
        const existing = await this.listRecords(config, record.zoneId);
        const name = toSubdomain(record.name, zone.domain);
        const match = existing.find((entry) => entry.type === record.type &&
            toSubdomain(entry.name, zone.domain) === name);
        const payload = toPayload(record, zone.domain);
        if (match) {
            await client(config).put(`/domains/${encodeURIComponent(record.zoneId)}/records/${encodeURIComponent(match.id)}`, payload);
            return { id: match.id };
        }
        const created = await client(config).post(`/domains/${encodeURIComponent(record.zoneId)}/records`, payload);
        return { id: String(created.id) };
    },
    async updateRecord(config, zoneId, recordId, record) {
        const zone = await client(config).get(`/domains/${encodeURIComponent(zoneId)}`);
        await client(config).put(`/domains/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordId)}`, toPayload({ ...record, zoneId }, zone.domain));
        return { id: recordId };
    },
    async deleteRecord(config, zoneId, recordId) {
        await client(config).delete(`/domains/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordId)}`);
    },
    async testConnection(config) {
        await client(config).get("/domains?page_size=1");
    },
};
