import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { paths } from "../constants/index.js";
import { db } from "../db/index.js";
import { certificates, domains, server, } from "../db/schema/index.js";
import { removeDirectoryIfExistsContent } from "../utils/filesystem/directory.js";
import { parseCertificate, privateKeyMatchesCertificate } from "../utils/tls/certificate.js";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { quote } from "shell-quote";
import { stringify } from "yaml";
import { writeFileRemote, execAsyncRemote } from "../utils/process/execAsync.js";
import { withTraefikLock } from "../utils/traefik/lock.js";
/** Days before expiration at which a certificate is considered expiring. */
export const CERTIFICATE_EXPIRING_DAYS = 30;
/**
 * Derives the lifecycle state Aether Mailer displays. Mirrors the states of issue #59:
 * a certificate without validity dates cannot be judged yet, so it stays
 * `pending` until its metadata has been extracted.
 */
export const getCertificateStatus = (certificate, now = new Date()) => {
    if (!certificate.notBefore || !certificate.notAfter)
        return "pending";
    const notAfter = certificate.notAfter.getTime();
    const notBefore = certificate.notBefore.getTime();
    if (notAfter < now.getTime())
        return "expired";
    if (notBefore > now.getTime())
        return "pending";
    const daysLeft = (notAfter - now.getTime()) / 1000 / 60 / 60 / 24;
    return daysLeft <= CERTIFICATE_EXPIRING_DAYS ? "expiring" : "active";
};
export const toPublicCertificate = (certificate) => {
    const { privateKey: _privateKey, ...rest } = certificate;
    const now = Date.now();
    return {
        ...rest,
        status: getCertificateStatus(certificate),
        daysUntilExpiration: certificate.notAfter
            ? Math.floor((certificate.notAfter.getTime() - now) / 1000 / 60 / 60 / 24)
            : null,
    };
};
/**
 * Extracts the metadata Aether Mailer persists alongside the PEM so the inventory can
 * show issuer, SANs and expiration without re-parsing on every read.
 */
const certificateMetadata = (certificateData) => {
    try {
        const parsed = parseCertificate(certificateData);
        return {
            notBefore: parsed.notBefore,
            notAfter: parsed.notAfter,
            issuer: parsed.issuer,
            commonName: parsed.commonName,
            subjectAltNames: parsed.hostnames,
        };
    }
    catch {
        // Unparsable certificates are rejected by validation before reaching
        // this point; store what we can instead of failing the write.
        return {
            notBefore: null,
            notAfter: null,
            issuer: null,
            commonName: null,
            subjectAltNames: [],
        };
    }
};
export const findCertificateById = async (certificateId) => {
    const certificate = await db.query.certificates.findFirst({
        where: eq(certificates.certificateId, certificateId),
    });
    if (!certificate) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Certificate not found",
        });
    }
    return certificate;
};
/**
 * Domains and the control plane that reference a certificate resolver. Used to
 * refuse deleting a certificate that is still serving traffic. A resolver name
 * is the certificate's `certificatePath`: that is the directory Traefik watches
 * and the value users pick in the domain form.
 */
export const findResolverUsage = async (resolver) => {
    const inUse = await db
        .select({ domainId: domains.domainId, host: domains.host })
        .from(domains)
        .where(and(eq(domains.certificateType, "custom"), eq(domains.customCertResolver, resolver)));
    const settings = await db.query.webServerSettings.findFirst({
        columns: { certificateType: true, customCertResolver: true },
    });
    if (settings?.certificateType === "custom" &&
        settings.customCertResolver === resolver) {
        inUse.push({ domainId: "control-plane", host: "aether-mailer dashboard" });
    }
    return inUse;
};
export const createCertificate = async (certificateData, organizationId) => {
    const certificate = await db
        .insert(certificates)
        .values({
        ...certificateData,
        organizationId: organizationId,
        ...certificateMetadata(certificateData.certificateData),
    })
        .returning();
    if (!certificate || certificate[0] === undefined) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Failed to create the certificate",
        });
    }
    const cer = certificate[0];
    // Awaited: returning before the files exist reports success for a
    // certificate Traefik cannot serve yet.
    try {
        await createCertificateFiles(cer);
    }
    catch (error) {
        // Roll back the row so a failed deploy does not leave a certificate
        // listed in the UI with no material on disk.
        await db
            .delete(certificates)
            .where(eq(certificates.certificateId, cer.certificateId));
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to write the certificate files",
        });
    }
    return cer;
};
/** Routes referencing a certificate through a persisted TLS plan. */
export const findTlsPlanCertificateUsage = async (certificate) => {
    const pathRef = certificate.certificatePath;
    const idRef = certificate.certificateId;
    const matches = (plan) => {
        if (!plan || typeof plan !== "object")
            return false;
        const value = plan;
        return value.certificatePath === pathRef || value.certificateId === idRef;
    };
    const domainRows = await db.query.domains.findMany({ columns: { host: true, tlsPlan: true } });
    const settingsRows = await db.query.webServerSettings.findMany({ columns: { host: true, tlsPlan: true } });
    const authRows = await db.query.forwardAuthSettings.findMany({ columns: { authDomain: true, tlsPlan: true } });
    return [
        ...domainRows.filter((row) => matches(row.tlsPlan)).map((row) => ({ host: row.host })),
        ...settingsRows.filter((row) => matches(row.tlsPlan)).map((row) => ({ host: row.host ?? "aether-mailer dashboard" })),
        ...authRows.filter((row) => matches(row.tlsPlan)).map((row) => ({ host: row.authDomain })),
    ];
};
export const removeCertificateById = async (certificateId) => {
    const certificate = await findCertificateById(certificateId);
    const certDir = certificateDirectory(certificate.certificatePath, !!certificate.serverId);
    if (!certificate.serverId && fs.existsSync(certDir) && fs.realpathSync(certDir) !== path.resolve(certDir))
        throw new Error("Unsafe certificate directory");
    const uses = [
        ...(await findResolverUsage(certificate.certificatePath)),
        ...(await findTlsPlanCertificateUsage(certificate)),
    ];
    if (uses.length) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: `This certificate is still used by: ${uses
                .map((use) => use.host)
                .join(", ")}. Detach it from those domains first.`,
        });
    }
    if (certificate.serverId) {
        await execAsyncRemote(certificate.serverId, `test "$(realpath ${quote([certDir])})" = ${quote([certDir])} && rm -rf ${quote([certDir])}`);
    }
    else {
        await removeDirectoryIfExistsContent(certDir);
    }
    const result = await db
        .delete(certificates)
        .where(eq(certificates.certificateId, certificateId))
        .returning();
    if (!result) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Failed to delete the certificate",
        });
    }
    return result;
};
export function certificateDirectory(name, remote) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name))
        throw new Error("Unsafe certificate path");
    return path.join(paths(remote).CERTIFICATES_PATH, name);
}
// Immutable generations: only the YAML pointer is switched, after both files are durable.
/**
 * Keep the active generation and a bounded set of recent generations.
 * Never remove material referenced by certificate.yml or by another route.
 */
const referencedGenerations = (config) => new Set([...config.matchAll(/([a-zA-Z0-9-]+)\.(?:crt|key)/g)].map(m => m[1]));
/**
 * Keep the active generation and a bounded set of recent generations.
 * Never remove material referenced by certificate.yml or by the previous
 * operational pointer. Ordering uses real file modification times, not random
 * generation-name ordering. If active references cannot be read, cleanup is
 * skipped instead of deleting potentially operational material.
 */
export const cleanupCertificateGenerations = async (certificate, keep = 3, preserve = new Set()) => {
    try {
        const dir = certificateDirectory(certificate.certificatePath, !!certificate.serverId);
        let generations = [];
        let active = new Set();
        if (certificate.serverId) {
            const { stdout } = await execAsyncRemote(certificate.serverId, `cat ${quote([path.join(dir, "certificate.yml")])} 2>/dev/null || true`);
            active = referencedGenerations(stdout);
            const previous = await execAsyncRemote(certificate.serverId, `cat ${quote([path.join(dir, "certificate.yml.previous")])} 2>/dev/null || true`);
            for (const name of referencedGenerations(previous.stdout))
                preserve.add(name);
            const listed = await execAsyncRemote(certificate.serverId, `{ find ${quote([dir])} -maxdepth 1 -type f -name '*.crt' -printf '%T@ %f\n'; find ${quote([dir])} -maxdepth 1 -type f -name '*.key' -printf '%T@ %f\n'; } 2>/dev/null || true`);
            const times = new Map();
            for (const line of listed.stdout.split("\n")) {
                const match = line.trim().match(/^(\d+(?:\.\d+)?)\s+([a-zA-Z0-9-]+)\.(?:crt|key)$/);
                if (!match)
                    continue;
                const name = match[2];
                times.set(name, Math.max(times.get(name) ?? 0, Number(match[1])));
            }
            generations = [...times.entries()].map(([name, mtime]) => ({ name, mtime }));
        }
        else {
            if (!fs.existsSync(dir))
                return;
            if (fs.realpathSync(dir) !== path.resolve(dir))
                return;
            const configPath = path.join(dir, "certificate.yml");
            const config = fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : "";
            active = referencedGenerations(config);
            const previousPath = path.join(dir, "certificate.yml.previous");
            if (fs.existsSync(previousPath)) {
                for (const name of referencedGenerations(fs.readFileSync(previousPath, "utf8")))
                    preserve.add(name);
            }
            const times = new Map();
            for (const entry of fs.readdirSync(dir)) {
                const match = entry.match(/^([a-zA-Z0-9-]+)\.(crt|key)$/);
                if (!match)
                    continue;
                const name = match[1];
                const stat = fs.statSync(path.join(dir, entry));
                times.set(name, Math.max(times.get(name) ?? 0, stat.mtimeMs));
            }
            generations = [...times.entries()].map(([name, mtime]) => ({ name, mtime }));
        }
        if (active.size === 0)
            return;
        generations.sort((a, b) => a.mtime - b.mtime);
        const keepNames = new Set([...active, ...preserve, ...generations.slice(-keep).map(g => g.name)]);
        const obsolete = generations.map(g => g.name).filter(name => !keepNames.has(name)).slice(0, 50);
        for (const name of obsolete) {
            for (const ext of ["crt", "key"]) {
                const target = path.join(dir, `${name}.${ext}`);
                if (certificate.serverId)
                    await execAsyncRemote(certificate.serverId, `rm -f ${quote([target])}`).catch(() => undefined);
                else
                    fs.rmSync(target, { force: true });
            }
        }
    }
    catch { /* best-effort bounded cleanup */ }
};
export const createCertificateFiles = async (certificate) => {
    const { serverId, certificatePath, certificateData, privateKey } = certificate;
    // Reject mismatched material before any pointer can reference it.
    parseCertificate(certificateData);
    if (!privateKeyMatchesCertificate(certificateData, privateKey))
        throw new Error("CERTIFICATE_KEY_MISMATCH");
    await withTraefikLock({ serverId, resource: `certificate:${certificatePath}` }, async () => {
        const dir = certificateDirectory(certificatePath, !!serverId);
        const generation = randomUUID();
        const certFile = path.join(dir, `${generation}.crt`);
        const keyFile = path.join(dir, `${generation}.key`);
        const tmp = path.join(dir, `${generation}.tmp`);
        const config = path.join(dir, "certificate.yml");
        const previousConfig = path.join(dir, "certificate.yml.previous");
        const yaml = stringify({ tls: { certificates: [{ certFile, keyFile }] } });
        let previousYaml = "";
        if (serverId) {
            const q = quote([dir]);
            try {
                await execAsyncRemote(serverId, `set -eu
umask 077
mkdir -p ${q}
test "$(realpath ${q})" = ${q}`);
                previousYaml = (await execAsyncRemote(serverId, `cat ${quote([config])} 2>/dev/null || true`)).stdout ?? "";
                await writeFileRemote(serverId, certFile, certificateData, true);
                await writeFileRemote(serverId, keyFile, privateKey, true);
                await writeFileRemote(serverId, tmp, yaml, true);
                if (previousYaml.trim() && referencedGenerations(previousYaml).size > 0) {
                    const prevTmp = `${previousConfig}.${randomUUID()}.tmp`;
                    const encoded = Buffer.from(previousYaml, "utf8").toString("base64");
                    await execAsyncRemote(serverId, `set -eu; umask 077; printf '%s' ${quote([encoded])} | base64 -d > ${quote([prevTmp])} && mv -fT ${quote([prevTmp, previousConfig])}`);
                }
                await execAsyncRemote(serverId, `mv -fT ${quote([tmp, config])}`);
            }
            catch (error) {
                await execAsyncRemote(serverId, `rm -f ${quote([certFile, keyFile, tmp])}`).catch(() => undefined);
                throw error;
            }
        }
        else {
            fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
            if (fs.realpathSync(dir) !== path.resolve(dir))
                throw new Error("Unsafe certificate directory");
            try {
                previousYaml = fs.existsSync(config) ? fs.readFileSync(config, "utf8") : "";
                for (const [file, content] of [[certFile, certificateData], [keyFile, privateKey], [tmp, yaml]]) {
                    fs.writeFileSync(file, content, { flag: "wx", mode: 0o600, flush: true });
                }
                if (previousYaml.trim() && referencedGenerations(previousYaml).size > 0) {
                    atomicWriteLocalFile(previousConfig, previousYaml);
                }
                fs.renameSync(tmp, config);
            }
            catch (error) {
                for (const file of [certFile, keyFile, tmp])
                    fs.rmSync(file, { force: true });
                throw error;
            }
        }
        await cleanupCertificateGenerations(certificate, 3, referencedGenerations(previousYaml));
    });
};
const atomicWriteLocalFile = (target, content) => {
    const tmp = `${target}.${randomUUID()}.tmp`;
    try {
        fs.writeFileSync(tmp, content, { flag: "wx", mode: 0o600, flush: true });
        fs.renameSync(tmp, target);
    }
    catch (error) {
        fs.rmSync(tmp, { force: true });
        throw error;
    }
};
export const updateCertificate = async (certificateId, updates) => {
    return db.transaction(async (tx) => {
        const updated = await tx
            .update(certificates)
            .set({
            ...updates,
            ...(updates.certificateData
                ? certificateMetadata(updates.certificateData)
                : {}),
            updatedAt: new Date(),
        })
            .where(eq(certificates.certificateId, certificateId))
            .returning();
        if (!updated || updated[0] === undefined) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Failed to update the certificate",
            });
        }
        const cert = updated[0];
        // If cert data or private key changed, rewrite files
        if (updates.certificateData || updates.privateKey) {
            await createCertificateFiles(cert);
        }
        return cert;
    });
};
/**
 * Columns safe to expose. `privateKey` is excluded at the SQL level so a list
 * request never loads secret material into memory.
 */
const publicColumns = {
    certificateId: certificates.certificateId,
    name: certificates.name,
    certificateData: certificates.certificateData,
    certificatePath: certificates.certificatePath,
    autoRenew: certificates.autoRenew,
    organizationId: certificates.organizationId,
    serverId: certificates.serverId,
    notBefore: certificates.notBefore,
    notAfter: certificates.notAfter,
    issuer: certificates.issuer,
    commonName: certificates.commonName,
    subjectAltNames: certificates.subjectAltNames,
    createdAt: certificates.createdAt,
    updatedAt: certificates.updatedAt,
};
/** Certificates of an organization, without any secret material. */
export const findCertificatesByOrganization = async (organizationId) => {
    // The inventory needs the target server label, so the server row is joined in.
    // It stays a projection: `privateKey` is never selected.
    const rows = await db
        .select({
        ...publicColumns,
        serverName: server.name,
        serverIpAddress: server.ipAddress,
    })
        .from(certificates)
        .leftJoin(server, eq(certificates.serverId, server.serverId))
        .where(eq(certificates.organizationId, organizationId));
    return rows.map((row) => {
        const { serverName, serverIpAddress, ...certificateRow } = row;
        return {
            ...toPublicCertificate(certificateRow),
            server: serverName && serverIpAddress
                ? { name: serverName, ipAddress: serverIpAddress }
                : null,
        };
    });
};
export const findPublicCertificateById = async (certificateId) => toPublicCertificate(await findCertificateById(certificateId));
