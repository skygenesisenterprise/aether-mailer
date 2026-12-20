import { Buffer } from "node:buffer";
import { createDnsHttp, stripTrailingDot } from "../http.js";
const decode = (value) => Buffer.from(value, "base64").toString("utf8");
const encode = (value) => Buffer.from(value, "utf8").toString("base64");
/**
 * CoreDNS has no management API: its etcd plugin reads records from etcd using
 * the `/skydns` layout, so the adapter drives the etcd v3 HTTP gateway.
 */
const client = (config) => {
    const endpoint = config.etcdEndpoints.split(",")[0]?.trim() ?? "";
    return createDnsHttp("CoreDNS", {
        baseUrl: endpoint,
        headers: {
            ...(config.username && config.password
                ? { Authorization: `Basic ${btoa(`${config.username}:${config.password}`)}` }
                : {}),
        },
    });
};
/** Skydns reverses the domain labels into a path under /skydns. */
const toSkydnsKey = (name) => {
    const labels = stripTrailingDot(name).split(".").reverse();
    return `/skydns/${labels.join("/")}`;
};
const fromSkydnsKey = (key) => {
    const labels = key.replace(/^\/skydns\/?/, "").split("/").filter(Boolean);
    return labels.reverse().join(".");
};
const formatContent = (value, type) => {
    if (type === "MX")
        return `${value.priority ?? 10} ${value.host}`;
    if (type === "SRV") {
        return `${value.priority ?? 0} ${value.weight ?? 0} ${value.port ?? 0} ${value.host}`;
    }
    return value.host;
};
export const corednsClient = {
    async listZones(config) {
        // CoreDNS zones are declared because etcd stores records, not zones.
        const zones = [];
        for (const zone of config.zones ?? []) {
            zones.push({ id: stripTrailingDot(zone), name: stripTrailingDot(zone) });
        }
        return zones;
    },
    async listRecords(config, zoneId) {
        const prefix = toSkydnsKey(zoneId);
        const response = await client(config).post("/v3/kv/range", {
            key: encode(prefix),
            range_end: encode(`${prefix}0`),
        });
        const records = [];
        for (const kv of response.kvs ?? []) {
            let value;
            try {
                value = JSON.parse(decode(kv.value));
            }
            catch {
                continue;
            }
            const name = fromSkydnsKey(kv.key);
            const type = value.port
                ? "SRV"
                : value.priority && !value.port
                    ? "MX"
                    : name.includes("_acme-challenge")
                        ? "TXT"
                        : "A";
            records.push({
                id: kv.key,
                type,
                name,
                content: formatContent(value, type),
                ttl: value.ttl ?? 300,
            });
        }
        return records;
    },
    async upsertRecord(config, record) {
        const key = toSkydnsKey(record.name);
        const value = { host: record.content.trim() };
        if (record.ttl)
            value.ttl = record.ttl;
        if (record.type === "MX" || record.type === "SRV") {
            const parts = record.content.trim().split(/\s+/);
            if (record.type === "SRV") {
                const [priority, weight, port, host] = parts;
                Object.assign(value, {
                    host,
                    priority: Number(priority),
                    weight: Number(weight),
                    port: Number(port),
                });
            }
            else {
                value.priority = Number(parts[0]);
                value.host = parts.slice(1).join(" ");
            }
        }
        await client(config).post("/v3/kv/put", {
            key: encode(key),
            value: encode(JSON.stringify(value)),
        });
        return { id: key };
    },
    async updateRecord(config, zoneId, recordId, record) {
        await client(config).post("/v3/kv/deleterange", {
            key: encode(recordId),
        });
        return await this.upsertRecord(config, { ...record, zoneId });
    },
    async deleteRecord(config, _zoneId, recordId) {
        await client(config).post("/v3/kv/deleterange", {
            key: encode(recordId),
        });
    },
    async testConnection(config) {
        await client(config).post("/v3/kv/range", {
            key: encode("/skydns/"),
        });
    },
};
