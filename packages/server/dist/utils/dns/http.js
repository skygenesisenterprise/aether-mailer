import { dnsFetch } from "./types.js";
export class DnsHttpError extends Error {
    provider;
    path;
    status;
    constructor(provider, path, status, detail) {
        super(`${provider}: request to ${path} failed${detail ? `: ${detail}` : ` (status ${status})`}`);
        this.provider = provider;
        this.path = path;
        this.status = status;
        this.name = "DnsHttpError";
    }
}
const extractDetail = async (response) => {
    try {
        const body = await response.text();
        if (!body)
            return undefined;
        try {
            const parsed = JSON.parse(body);
            const candidate = parsed.message ??
                parsed.error ??
                parsed.errorMessage ??
                parsed.errors ??
                parsed.detail;
            if (typeof candidate === "string")
                return candidate;
            if (Array.isArray(candidate)) {
                return candidate
                    .map((entry) => typeof entry === "string"
                    ? entry
                    : (entry.message ?? ""))
                    .filter(Boolean)
                    .join(", ");
            }
        }
        catch {
            // Not JSON — fall back to the raw body, trimmed to a sane length.
            return body.slice(0, 200);
        }
        return body.slice(0, 200);
    }
    catch {
        return undefined;
    }
};
export const createDnsHttp = (provider, options) => {
    const base = options.baseUrl.replace(/\/+$/, "");
    const request = async (path, init = {}) => {
        const response = await dnsFetch(`${base}${path}`, {
            ...init,
            headers: {
                Accept: "application/json",
                ...options.headers,
                ...init.headers,
            },
        });
        if (!response.ok) {
            throw new DnsHttpError(provider, path, response.status, await extractDetail(response));
        }
        if (response.status === 204)
            return undefined;
        const text = await response.text();
        if (!text)
            return undefined;
        return JSON.parse(text);
    };
    return {
        get: (path) => request(path),
        post: (path, body) => request(path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        }),
        put: (path, body) => request(path, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        }),
        patch: (path, body) => request(path, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        }),
        delete: (path) => request(path, { method: "DELETE" }),
    };
};
export const stripTrailingDot = (name) => name.replace(/\.$/, "");
export const ensureTrailingDot = (name) => name.endsWith(".") ? name : `${name}.`;
export const buildRecordId = (type, name) => `${type}:${stripTrailingDot(name)}`;
export const parseRecordId = (provider, id) => {
    const separatorIndex = id.indexOf(":");
    if (separatorIndex === -1) {
        throw new Error(`${provider}: invalid record id "${id}"`);
    }
    return {
        type: id.slice(0, separatorIndex),
        name: id.slice(separatorIndex + 1),
    };
};
/** The subdomain part of a name relative to its zone, with "" for the apex. */
export const toSubdomain = (name, zone) => {
    const fqdn = stripTrailingDot(name);
    const zoneName = stripTrailingDot(zone);
    if (fqdn === zoneName)
        return "";
    const suffix = `.${zoneName}`;
    return fqdn.endsWith(suffix) ? fqdn.slice(0, -suffix.length) : fqdn;
};
/** Rebuilds an absolute name from a provider's zone-relative value. */
export const toFqdn = (subdomain, zone) => {
    const zoneName = stripTrailingDot(zone);
    if (!subdomain || subdomain === "@")
        return zoneName;
    return subdomain.endsWith(zoneName) ? subdomain : `${subdomain}.${zoneName}`;
};
export const quoteTxt = (value) => value.startsWith('"') ? value : JSON.stringify(value);
export const unquoteTxt = (value) => value.replace(/^"|"$/g, "").replace(/\\"/g, '"');
/** Formats `priority value` pairs (MX) from a single inline content string. */
export const parsePriorityValue = (value, fallbackPriority = 10) => {
    const match = /^(\d+)\s+(\S.*)$/.exec(value.trim());
    return match
        ? { priority: Number(match[1]), value: match[2] }
        : { priority: fallbackPriority, value: value.trim() };
};
export const formatPriorityValue = (priority, value) => (priority != null ? `${priority} ${value}` : value);
