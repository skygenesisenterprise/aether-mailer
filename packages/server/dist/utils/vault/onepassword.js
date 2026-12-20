import { vaultFetch } from "./types.js";
const baseUrl = (config) => config.connectUrl.replace(/\/+$/, "");
const request = async (config, path) => {
    let response;
    try {
        response = await vaultFetch(`${baseUrl(config)}${path}`, {
            headers: {
                Authorization: `Bearer ${config.token}`,
                Accept: "application/json",
            },
        });
    }
    catch {
        throw new Error(`1Password Connect: the server at "${config.connectUrl}" is unreachable`);
    }
    if (!response.ok) {
        throw new Error(`1Password Connect: request to "${path}" failed (status ${response.status})`);
    }
    return (await response.json());
};
/**
 * References look like `<vaultId>/<itemId>` (password field) or
 * `<vaultId>/<itemId>/<field label>`.
 */
const parseRef = (ref) => {
    const [vaultId, itemId, ...fieldParts] = ref.split("/");
    if (!vaultId || !itemId) {
        throw new Error(`Invalid 1Password reference "${ref}": expected format <vaultId>/<itemId>[/<field>]`);
    }
    return {
        vaultId,
        itemId,
        field: fieldParts.length > 0 ? fieldParts.join("/") : undefined,
    };
};
const fieldLabels = (item) => (item.fields ?? [])
    .map((field) => field.label ?? field.id ?? "unnamed")
    .join(", ");
const pickField = (item, requested) => {
    const fields = (item.fields ?? []).filter((field) => field.value !== undefined && field.value !== null);
    if (requested) {
        const match = fields.find((field) => field.label?.toLowerCase() === requested.toLowerCase() ||
            field.id === requested);
        if (!match) {
            throw new Error(`1Password: field "${requested}" not found (available: ${fieldLabels(item) || "none"})`);
        }
        return match;
    }
    const password = fields.find((field) => field.label?.toLowerCase() === "password");
    if (password) {
        return password;
    }
    if (fields.length === 1) {
        const single = fields[0];
        if (single) {
            return single;
        }
    }
    throw new Error(`1Password: the item holds several fields (${fieldLabels(item)}) — use <vaultId>/<itemId>/<field>`);
};
export const onepasswordClient = {
    async getSecrets(config, refs) {
        const result = {};
        const byItem = new Map();
        for (const ref of refs) {
            const { vaultId, itemId } = parseRef(ref);
            const key = `${vaultId}/${itemId}`;
            byItem.set(key, [...(byItem.get(key) ?? []), ref]);
        }
        for (const [itemRef, itemRefs] of byItem) {
            const [vaultId, itemId] = itemRef.split("/");
            const item = await request(config, `/v1/vaults/${vaultId}/items/${itemId}`);
            for (const ref of itemRefs) {
                const { field } = parseRef(ref);
                const match = pickField(item, field);
                result[ref] = match.value ?? "";
            }
        }
        return result;
    },
    async testConnection(config) {
        const vaults = await request(config, "/v1/vaults");
        if (!Array.isArray(vaults)) {
            throw new Error("1Password Connect: unexpected response for /v1/vaults");
        }
    },
    async listSecretNames(config) {
        const vaults = await request(config, "/v1/vaults");
        const names = [];
        for (const vault of vaults.slice(0, 10)) {
            if (!vault.id)
                continue;
            try {
                const items = await request(config, `/v1/vaults/${vault.id}/items`);
                for (const item of items) {
                    if (!item.id)
                        continue;
                    names.push(`${vault.id}/${item.id}`);
                    if (names.length >= 500)
                        return names;
                }
            }
            catch {
                // A vault without read access is skipped rather than failing the list.
            }
        }
        return names;
    },
};
