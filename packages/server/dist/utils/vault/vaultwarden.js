import { vaultFetch } from "./types.js";
const trim = (value) => value.replace(/\/+$/, "");
const tokenCache = new Map();
const cacheKey = (config) => `${config.identityUrl}|${config.clientId}|${config.clientSecret}`;
const accessToken = async (config) => {
    const key = cacheKey(config);
    const cached = tokenCache.get(key);
    if (cached && cached.expiresAt > Date.now() + 60_000) {
        return cached.token;
    }
    let response;
    try {
        response = await vaultFetch(`${trim(config.identityUrl)}/connect/token`, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                grant_type: "client_credentials",
                client_id: config.clientId,
                client_secret: config.clientSecret,
                scope: "sm.secret.read sm.project.read",
            }).toString(),
        });
    }
    catch {
        throw new Error(`Vaultwarden: the identity endpoint "${config.identityUrl}" is unreachable`);
    }
    if (!response.ok) {
        let detail = "";
        try {
            const body = (await response.json());
            detail = body.error_description ?? body.error ?? "";
        }
        catch { }
        throw new Error(`Vaultwarden: authentication failed (status ${response.status}${detail ? `: ${detail}` : ""})`);
    }
    const body = (await response.json());
    if (!body.access_token) {
        throw new Error("Vaultwarden: the identity endpoint returned no access token");
    }
    tokenCache.set(key, {
        token: body.access_token,
        expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000,
    });
    return body.access_token;
};
const request = async (config, path) => {
    const token = await accessToken(config);
    let response;
    try {
        response = await vaultFetch(`${trim(config.apiUrl)}${path}`, {
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });
    }
    catch {
        throw new Error(`Vaultwarden: request to "${path}" failed or timed out`);
    }
    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            tokenCache.delete(cacheKey(config));
        }
        let detail = "";
        try {
            const body = (await response.json());
            detail =
                body.message ?? body.error_description ?? body.error ?? "";
        }
        catch { }
        throw new Error(`Vaultwarden: request to "${path}" failed (status ${response.status}${detail ? `: ${detail}` : ""})`);
    }
    return (await response.json());
};
const parseList = (body) => {
    if (Array.isArray(body))
        return body;
    const record = body;
    const list = record.data ?? record.secrets ?? record.items;
    return Array.isArray(list) ? list : [];
};
const listOrganizationSecrets = async (config) => parseList(await request(config, `/sm/organizations/${encodeURIComponent(config.organizationId)}/secrets`));
/**
 * References are the secret key (`MY_SECRET`) or its id (UUID).
 */
const findSecret = async (config, reference) => {
    const secrets = await listOrganizationSecrets(config);
    const match = secrets.find((secret) => secret.id === reference ||
        secret.key?.toLowerCase() === reference.toLowerCase());
    if (!match?.id) {
        throw new Error(`Vaultwarden: no secret "${reference}" in organization ${config.organizationId}`);
    }
    return match;
};
export const vaultwardenClient = {
    async getSecrets(config, refs) {
        const result = {};
        for (const ref of refs) {
            const secret = await findSecret(config, ref);
            if (typeof secret.value === "string") {
                result[ref] = secret.value;
                continue;
            }
            // The list endpoint may omit values: fall back to the detail endpoints.
            const detail = await request(config, `/sm/secrets/${secret.id}`);
            if (typeof detail.value === "string") {
                result[ref] = detail.value;
                continue;
            }
            const valueBody = await request(config, `/sm/secrets/${secret.id}/value`);
            const value = typeof valueBody === "string"
                ? valueBody
                : valueBody
                    .value ??
                    valueBody.data?.value;
            if (typeof value !== "string") {
                throw new Error(`Vaultwarden: could not read the value of secret "${ref}"`);
            }
            result[ref] = value;
        }
        return result;
    },
    async testConnection(config) {
        await listOrganizationSecrets(config);
    },
    async listSecretNames(config) {
        const secrets = await listOrganizationSecrets(config);
        return secrets
            .map((secret) => secret.key ?? secret.id ?? "")
            .filter((name) => name.length > 0)
            .sort();
    },
};
