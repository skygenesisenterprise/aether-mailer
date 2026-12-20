import { db } from "../db/index.js";
import { webServerSettings } from "../db/schema/index.js";
import { eq } from "drizzle-orm";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { paths } from "../constants/index.js";
import { hasDashboardRedirect } from "../setup/traefik-setup.js";
import { atomicWriteLocal } from "../utils/traefik/application.js";
import { withTraefikLock } from "../utils/traefik/lock.js";
import { readMainConfig, updateServerTraefik, writeMainConfig } from "../utils/traefik/web-server.js";
/**
 * Get the web server settings (singleton - only one row should exist)
 */
export const getWebServerSettings = async () => {
    const settings = await db.query.webServerSettings.findFirst({
        orderBy: (settings, { asc }) => [asc(settings.createdAt)],
    });
    if (!settings) {
        // Create default settings if none exist
        const [newSettings] = await db
            .insert(webServerSettings)
            .values({})
            .returning();
        return newSettings;
    }
    return settings;
};
/**
 * Update web server settings
 */
export const updateWebServerSettings = async (updates) => {
    const current = await getWebServerSettings();
    const [updated] = await db
        .update(webServerSettings)
        .set({
        ...updates,
        updatedAt: new Date(),
    })
        .where(eq(webServerSettings.id, current?.id ?? ""))
        .returning();
    return updated;
};
const dashboardFiles = () => {
    const { MAIN_TRAEFIK_PATH, DYNAMIC_TRAEFIK_PATH } = paths();
    const route = join(DYNAMIC_TRAEFIK_PATH, "aether-mailer.yml");
    return { route, good: `${route}.last-good`, journal: join(MAIN_TRAEFIK_PATH, ".dashboard.pending") };
};
const read = (file) => existsSync(file) ? readFileSync(file, "utf8") : null;
const restore = (file, value) => {
    if (read(file) === value)
        return;
    if (value === null)
        rmSync(file, { force: true });
    else
        atomicWriteLocal(file, value);
    if (read(file) !== value)
        throw new Error("ROLLBACK_FAILED");
};
// PostgreSQL is the commit point. Only include routing fields, never SSH keys
// or unrelated settings. Both reads come from PostgreSQL (including JSONB).
const revision = (row) => JSON.stringify([
    row.id, row.host, row.https, row.certificateType, row.customCertResolver,
    row.letsEncryptEmail, row.tlsPlan,
]);
async function recoverPending(current) {
    const files = dashboardFiles();
    const pending = read(files.journal);
    if (!pending)
        return;
    const previous = JSON.parse(pending);
    if (revision(current) === previous.revision) {
        restore(files.route, previous.route);
        restore(files.good, previous.good);
        if (previous.staticConfig && readMainConfig() !== previous.staticConfig) {
            // Don't replace administrator edits made while the process was down.
            const active = parse(readMainConfig() ?? "");
            const old = parse(previous.staticConfig);
            const acme = active?.certificatesResolvers?.letsencrypt?.acme;
            if (!acme)
                throw new Error("ROLLBACK_FAILED");
            acme.email = old?.certificatesResolvers?.letsencrypt?.acme?.email;
            if (JSON.stringify(active) !== JSON.stringify(old))
                throw new Error("ROLLBACK_FAILED");
            writeMainConfig(previous.staticConfig);
            const { reloadDockerResource } = await import("./settings.js");
            await reloadDockerResource("aether-mailer-traefik");
        }
    }
    rmSync(files.journal);
}
export async function recoverDashboardAssignment() {
    if (!existsSync(dashboardFiles().journal))
        return;
    await withTraefikLock({ resource: "file:aether-mailer" }, () => withTraefikLock({ resource: "static:traefik.yml" }, async () => {
        const current = await getWebServerSettings();
        if (!current)
            throw new Error("ROLLBACK_FAILED");
        await recoverPending(current);
    }));
}
export async function assignDashboardDomain(input, organizationId) {
    return withTraefikLock({ resource: "file:aether-mailer" }, (lock) => withTraefikLock({ resource: "static:traefik.yml" }, async (staticLock) => {
        const current = await getWebServerSettings();
        if (!current)
            throw new Error("SETTINGS_NOT_FOUND");
        await recoverPending(current);
        const host = input.host?.trim();
        if (!host)
            throw new Error("INVALID_HOSTNAME");
        // Only the explicit admin action may replace the instance-wide contact.
        // Keep accepting legacy clients that submit the existing value.
        const { letsEncryptEmail, ...routing } = input;
        if (letsEncryptEmail && letsEncryptEmail.trim().toLowerCase() !== current.letsEncryptEmail?.trim().toLowerCase()) {
            const { resolveAcmeEmail } = await import("./acme-config.js");
            const contact = await resolveAcmeEmail(null);
            if (contact.state !== "configured" || contact.email?.toLowerCase() !== letsEncryptEmail.trim().toLowerCase())
                throw new Error("ACME_EMAIL_CONFIGURATION_MISMATCH");
        }
        const candidate = {
            ...current, host,
            https: input.https ?? current.https,
            certificateType: input.certificateType ?? current.certificateType,
            customCertResolver: input.customCertResolver === undefined ? current.customCertResolver : input.customCertResolver,
        };
        if (candidate.https && !hasDashboardRedirect())
            throw new Error("MIDDLEWARE_MISSING");
        const files = dashboardFiles();
        const snapshot = {
            revision: revision(current),
            route: read(files.route),
            good: read(files.good),
            staticConfig: null,
        };
        atomicWriteLocal(files.journal, JSON.stringify(snapshot));
        let committing = false;
        try {
            const { planTls } = await import("./tls-plan.js");
            candidate.tlsPlan = await planTls({
                ...candidate,
                tlsPlan: current.host === host ? current.tlsPlan : null,
            }, { serverId: null, organizationId }, candidate.letsEncryptEmail);
            await updateServerTraefik(candidate, host);
            await lock.assertOwned();
            await staticLock.assertOwned();
            committing = true;
            const result = await updateWebServerSettings({ ...routing, host, tlsPlan: candidate.tlsPlan });
            if (!result)
                throw new Error("SETTINGS_NOT_FOUND");
            rmSync(files.journal);
            return result;
        }
        catch (error) {
            await lock.assertOwned();
            await staticLock.assertOwned();
            try {
                // A connection loss during UPDATE has an ambiguous outcome.
                const persisted = committing ? await getWebServerSettings() : current;
                if (!persisted)
                    throw new Error("SETTINGS_NOT_FOUND");
                await recoverPending(persisted);
            }
            catch {
                throw new Error("ROLLBACK_FAILED");
            }
            if (committing)
                throw new Error("DASHBOARD_PERSIST_FAILED");
            throw error;
        }
    }));
}
