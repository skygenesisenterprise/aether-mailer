import { z } from "zod";
export const PLACEHOLDER_EMAILS = new Set([
    "test@localhost.com",
    "test@example.com",
    "",
]);
const normalizeEmail = (value) => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed.length > 0 ? trimmed : null;
};
const isPlaceholderEmail = (email) => {
    if (!email)
        return false;
    return PLACEHOLDER_EMAILS.has(email.toLowerCase());
};
const isValidEmail = (email) => z.string().email().safeParse(email).success;
export const inspectAcmeEmail = (value) => {
    if (value != null && typeof value !== "string")
        return { email: null, state: "invalid" };
    const email = normalizeEmail(value);
    if (!email)
        return { email: null, state: "missing" };
    if (isPlaceholderEmail(email))
        return { email: null, state: "missing" }; // legacy placeholder treated as unconfigured
    if (!isValidEmail(email))
        return { email, state: "invalid" };
    return { email, state: "configured" };
};
export function resolveAcmeEmailFromValues(input) {
    const traefik = inspectAcmeEmail(input.traefikEmail);
    const dbState = inspectAcmeEmail(input.dbEmail);
    if (dbState.state === "invalid") {
        // Invalid persisted value must not override a valid Traefik configuration.
        if (traefik.state === "configured") {
            return {
                email: traefik.email,
                state: "conflicting",
                source: "traefik",
                databaseEmail: dbState.email,
                traefikEmail: traefik.email,
                message: "Stored ACME contact email is invalid; using Traefik configuration.",
            };
        }
        return {
            email: null,
            state: "invalid",
            source: "database",
            databaseEmail: dbState.email,
            traefikEmail: traefik.email,
            message: "Stored ACME contact email is invalid.",
        };
    }
    if (dbState.state === "configured") {
        if (traefik.state === "configured" &&
            traefik.email.toLowerCase() !== dbState.email.toLowerCase()) {
            // DB is explicit admin setting; prefer it but report conflict for diagnostics/reconciliation.
            return {
                email: dbState.email,
                state: "conflicting",
                source: "database",
                databaseEmail: dbState.email,
                traefikEmail: traefik.email,
                message: "Stored ACME contact email differs from Traefik configuration.",
            };
        }
        if (traefik.state === "invalid") {
            return {
                email: dbState.email,
                state: "conflicting",
                source: "database",
                databaseEmail: dbState.email,
                traefikEmail: traefik.email,
                message: "Traefik ACME contact email is invalid.",
            };
        }
        return {
            email: dbState.email,
            state: "configured",
            source: "database",
            databaseEmail: dbState.email,
            traefikEmail: traefik.email,
        };
    }
    // No usable DB email. Fall back to Traefik only when it is valid.
    if (traefik.state === "configured") {
        return {
            email: traefik.email,
            state: "configured",
            source: "traefik",
            databaseEmail: null,
            traefikEmail: traefik.email,
        };
    }
    if (traefik.state === "invalid") {
        return {
            email: null,
            state: "invalid",
            source: "traefik",
            databaseEmail: null,
            traefikEmail: traefik.email,
            message: "Traefik ACME contact email is invalid.",
        };
    }
    return {
        email: null,
        state: "missing",
        source: "none",
        databaseEmail: null,
        traefikEmail: null,
        message: "ACME contact email is not configured.",
    };
}
export async function resolveAcmeEmail(serverId, provided) {
    const { getStaticConfig } = await import("./traefik-runtime.js");
    const { config } = await getStaticConfig(serverId);
    const traefikRaw = config?.certificatesResolvers?.letsencrypt?.acme?.email;
    let dbRaw = serverId ? null : provided;
    if (serverId === null && provided === undefined) {
        const { db } = await import("../db/index.js");
        const settings = await db.query.webServerSettings.findFirst({
            columns: { letsEncryptEmail: true },
            orderBy: (row, { asc }) => [asc(row.createdAt)],
        });
        dbRaw = settings?.letsEncryptEmail;
    }
    return resolveAcmeEmailFromValues({
        dbEmail: typeof dbRaw === "string" ? dbRaw : (dbRaw ?? null),
        traefikEmail: typeof traefikRaw === "string" ? traefikRaw : null,
    });
}
export async function requireAcmeEmail(serverId, provided) {
    const resolved = await resolveAcmeEmail(serverId, provided);
    if (resolved.state === "configured")
        return resolved.email;
    if (resolved.state === "conflicting") {
        // Admin correction path: prefer an explicitly configured valid DB email.
        // Also accept valid Traefik fallback when DB is invalid/missing.
        if (resolved.email)
            return resolved.email;
        throw new Error("ACME_EMAIL_CONFIGURATION_MISMATCH");
    }
    if (resolved.state === "invalid")
        throw new Error("ACME_EMAIL_INVALID");
    throw new Error("ACME_EMAIL_NOT_CONFIGURED");
}
