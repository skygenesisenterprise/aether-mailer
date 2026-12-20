import { createDnsHttp, stripTrailingDot } from "../http.js";
const API = "https://api.nsone.net/v1";
const client = (config) => createDnsHttp("NS1", {
    baseUrl: API,
    headers: { "X-NSONE-Key": config.apiKey.trim() },
});
const answerValues = (record) => record.short_answers?.length
    ? record.short_answers
    : (record.answers ?? []).flatMap((answer) => answer.answer ?? []);
export const ns1Client = {
    async listZones(config) {
        const zones = await client(config).get("/zones");
        return (zones ?? []).map((zone) => ({
            id: stripTrailingDot(zone.zone),
            name: stripTrailingDot(zone.zone),
        }));
    },
    async listRecords(config, zoneId) {
        const records = await client(config).get(`/zones/${encodeURIComponent(zoneId)}`);
        const flat = [];
        for (const record of records ?? []) {
            if (!record.type)
                continue;
            for (const value of answerValues(record)) {
                flat.push({
                    id: `${record.type}:${record.domain}`,
                    type: record.type,
                    name: stripTrailingDot(record.domain),
                    content: value,
                    ttl: record.ttl,
                });
            }
        }
        return flat;
    },
    async upsertRecord(config, record) {
        const values = record.content
            .split("\n")
            .map((value) => value.trim())
            .filter(Boolean);
        await client(config).post(`/zones/${encodeURIComponent(record.zoneId)}/${encodeURIComponent(record.type)}/${encodeURIComponent(stripTrailingDot(record.name))}`, {
            zone: record.zoneId,
            domain: stripTrailingDot(record.name),
            type: record.type,
            ttl: record.ttl ?? 300,
            answers: values.map((value) => ({ answer: [value] })),
        });
        return { id: `${record.type}:${stripTrailingDot(record.name)}` };
    },
    async updateRecord(config, zoneId, recordId, record) {
        const [type, name] = recordId.split(":");
        await client(config).delete(`/zones/${encodeURIComponent(zoneId)}/${encodeURIComponent(type ?? "")}/${encodeURIComponent(name ?? "")}`);
        return await this.upsertRecord(config, { ...record, zoneId });
    },
    async deleteRecord(config, zoneId, recordId) {
        const [type, name] = recordId.split(":");
        await client(config).delete(`/zones/${encodeURIComponent(zoneId)}/${encodeURIComponent(type ?? "")}/${encodeURIComponent(name ?? "")}`);
    },
    async testConnection(config) {
        await client(config).get("/zones");
    },
};
