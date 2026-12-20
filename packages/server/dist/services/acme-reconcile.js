import { createHash } from "node:crypto";
import { lstatSync } from "node:fs";
import { join } from "node:path";
import { stringify } from "yaml";
import { paths } from "../constants/index.js";
import { execAsync, execAsyncRemote, writeFileRemote, } from "../utils/process/execAsync.js";
import { atomicWriteLocal } from "../utils/traefik/application.js";
import { withTraefikLock } from "../utils/traefik/lock.js";
import { inspectAcmeEmail, resolveAcmeEmailFromValues } from "./acme-config.js";
import { reloadDockerResource } from "./settings.js";
import { getStaticConfig } from "./traefik-runtime.js";
import { getWebServerSettings, recoverDashboardAssignment, updateWebServerSettings, } from "./web-server-settings.js";
// Verify the mounted file, since a bind mount can still point at an old inode.
async function verifyMount(serverId, content) {
    const command = `set -e
id=$(docker ps -q --filter label=com.docker.swarm.service.name=aether-mailer-traefik)
if [ -z "$id" ]; then id=aether-mailer-traefik; fi
docker exec "$id" sha256sum /etc/traefik/traefik.yml`;
    const { stdout } = serverId
        ? await execAsyncRemote(serverId, command)
        : await execAsync(command, { timeoutMs: 15000 });
    if (stdout.trim().split(/\s+/)[0] !==
        createHash("sha256").update(content).digest("hex"))
        throw new Error("RUNTIME_VERIFICATION_UNAVAILABLE");
}
export async function reconcileAcmeEmail(value, serverId = null) {
    const { email, state } = inspectAcmeEmail(value);
    if (!email || state !== "configured")
        throw new Error("ACME_EMAIL_INVALID");
    if (!serverId)
        await recoverDashboardAssignment();
    return withTraefikLock({ serverId, resource: "static:traefik.yml" }, async (lock) => {
        const { raw, config } = await getStaticConfig(serverId);
        const acme = config?.certificatesResolvers?.letsencrypt?.acme;
        if (!raw || !acme || Buffer.byteLength(raw) >= 2 * 1024 * 1024)
            throw new Error("ACME_RESOLVER_NOT_CONFIGURED");
        const previous = serverId ? null : await getWebServerSettings();
        const file = join(paths(!!serverId).MAIN_TRAEFIK_PATH, "traefik.yml");
        const replace = async (content, expected) => {
            await lock.assertOwned();
            if ((await getStaticConfig(serverId)).raw !== expected)
                throw new Error("TRAEFIK_CONFIG_STALE");
            if (serverId)
                await writeFileRemote(serverId, file, content);
            else {
                if (!lstatSync(file).isFile())
                    throw new Error("TRAEFIK_CONFIGURATION_FAILED");
                atomicWriteLocal(file, content);
            }
        };
        const changed = typeof acme.email !== "string" ||
            acme.email.trim().toLowerCase() !== email.toLowerCase();
        acme.email = email;
        const candidate = changed ? stringify(config) : raw;
        let written = false;
        let committing = false;
        try {
            if (changed) {
                await replace(candidate, raw);
                written = true;
                await reloadDockerResource("aether-mailer-traefik", serverId ?? undefined);
            }
            await verifyMount(serverId, candidate);
            const actual = await getStaticConfig(serverId);
            if (actual.raw !== candidate)
                throw new Error("TRAEFIK_CONFIG_STALE");
            const traefikEmail = actual.config?.certificatesResolvers?.letsencrypt?.acme?.email;
            await lock.assertOwned();
            // Remote contacts belong exclusively to the target's static config.
            let dbEmail = previous?.letsEncryptEmail;
            if (!serverId && dbEmail !== email) {
                committing = true;
                dbEmail = (await updateWebServerSettings({ letsEncryptEmail: email }))
                    ?.letsEncryptEmail;
            }
            const result = resolveAcmeEmailFromValues({ dbEmail, traefikEmail });
            if (result.state !== "configured" ||
                !result.traefikEmail ||
                (!serverId && dbEmail !== email))
                throw new Error("ACME_EMAIL_CONFIGURATION_MISMATCH");
            return result;
        }
        catch (error) {
            let rollbackFailed = false;
            if (committing) {
                try {
                    await lock.assertOwned();
                    const current = await getWebServerSettings();
                    if (current?.letsEncryptEmail === email) {
                        const restored = await updateWebServerSettings({
                            letsEncryptEmail: previous?.letsEncryptEmail ?? null,
                        });
                        if (!restored ||
                            restored.letsEncryptEmail !==
                                (previous?.letsEncryptEmail ?? null))
                            throw new Error("ROLLBACK_FAILED");
                    }
                }
                catch {
                    rollbackFailed = true;
                }
            }
            if (written) {
                try {
                    await replace(raw, candidate);
                    await reloadDockerResource("aether-mailer-traefik", serverId ?? undefined);
                    await verifyMount(serverId, raw);
                }
                catch {
                    rollbackFailed = true;
                }
            }
            if (rollbackFailed)
                throw new Error("ROLLBACK_FAILED");
            throw error;
        }
    });
}
