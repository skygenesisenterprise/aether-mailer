import { createDnsHttp, stripTrailingDot, toSubdomain } from "../http.js";
const API = "https://desec.io/api/v1";
const client = (config) => createDnsHttp("deSEC", {
    baseUrl: API,
    headers: { Authorization: `Token ${config.apiToken.trim()}` },
});
export const desecClient = {
    async listZones(config) {
        const domains = await client(config).get("/domains/");
        return (domains ?? []).map((domain) => ({
            id: stripTrailingDot(domain.name),
            name: stripTrailingDot(domain.name),
        }));
    },
    async listRecords(config, zoneId) {
        const rrsets = await client(config).get(`/domains/${encodeURIComponent(zoneId)}/rrsets/`);
        const records = [];
        for (const rrset of rrsets ?? []) {
            const subname = rrset.subname ?? "";
            const name = subname ? `${subname}.${zoneId}` : zoneId;
            for (const value of rrset.records ?? []) {
                records.push({
                    id: `${rrset.type}:${subname}`,
                    type: rrset.type,
                    name: stripTrailingDot(name),
                    content: value,
                    ttl: rrset.ttl,
                });
            }
        }
        return records;
    },
    async upsertRecord(config, record) {
        const subname = toSubdomain(record.name, record.zoneId);
        await client(config).put(`/domains/${encodeURIComponent(record.zoneId)}/rrsets/${encodeURIComponent(subname || "@")}/${encodeURIComponent(record.type)}/`, {
            ttl: record.ttl ?? 3600,
            records: record.content
                .split("\n")
                .map((value) => value.trim())
                .filter(Boolean),
        });
        return { id: `${record.type}:${subname}` };
    },
    async updateRecord(config, zoneId, recordId, record) {
        const [type, subname] = recordId.split(":");
        await client(config).delete(`/domains/${encodeURIComponent(zoneId)}/rrsets/${encodeURIComponent(subname || "@")}/${encodeURIComponent(type)}/`);
        return await this.upsertRecord(config, { ...record, zoneId });
    },
    async deleteRecord(config, zoneId, recordId) {
        const [type, subname] = recordId.split(":");
        await client(config).delete(`/domains/${encodeURIComponent(zoneId)}/rrsets/${encodeURIComponent(subname || "@")}/${encodeURIComponent(type ?? "")}/`);
    },
    async testConnection(config) {
        await client(config).get("/domains/");
    },
};
