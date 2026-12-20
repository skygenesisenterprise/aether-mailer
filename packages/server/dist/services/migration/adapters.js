import { DOKPLOY_DESTINATION_CAPABILITIES, DOKPLOY_SOURCE_CAPABILITIES, AETHER_MAILER_DESTINATION_CAPABILITIES, AETHER_MAILER_SOURCE_CAPABILITIES, } from "./capabilities.js";
import { buildCompatibilityReport, buildMigrationPlan } from "./planning.js";
function isAetherMailerInfra(name) {
    return name === "aether-mailer" || name.startsWith("aether-mailer-") || name.startsWith("aether-mailer.");
}
function isDokployAttributed(networks, labels) {
    const nets = networks.split(",").map((s) => s.trim());
    if (nets.some((n) => /dokploy/i.test(n) && !/aether-mailer/i.test(n)))
        return true;
    if (/(^|[, ])com\.dokploy/i.test(labels))
        return true;
    return false;
}
function collectDomains(labels) {
    const out = [];
    for (const mm of labels.matchAll(/Host\([`"]([^`"]+)[`"]\)/g)) {
        if (mm[1])
            out.push(mm[1]);
    }
    return [...new Set(out)];
}
export function buildInventoryFromDockerMetadata(args) {
    const resources = [];
    const unattributed = [];
    let stoppedIds = [];
    for (const c of args.containers) {
        if (isAetherMailerInfra(c.name))
            continue;
        if (/traefik/i.test(c.name) && !/dokploy/i.test(c.name + (c.image ?? "")))
            continue;
        const attributed = isDokployAttributed(c.networks, c.labels);
        const domains = collectDomains(c.labels);
        const base = {
            sourceRef: `docker:${c.name}`,
            metadata: {
                image: c.image ?? null,
                networks: c.networks || null,
                running: c.running ?? true,
            },
        };
        if (attributed) {
            const id = `app:${c.name}`;
            resources.push({ id, kind: "application", name: c.name, attributed: true, ...base });
            for (const d of domains) {
                resources.push({
                    id: `domain:${d}`,
                    kind: "domain",
                    name: d,
                    sourceRef: `docker:${c.name}`,
                    metadata: { host: d },
                    attributed: true,
                });
            }
            if (c.running === false)
                stoppedIds.push(id);
        }
        else {
            unattributed.push({
                id: `unattributed:${c.name}`,
                kind: "application",
                name: c.name,
                attributed: false,
                ...base,
            });
        }
    }
    for (const n of args.networks) {
        if (/aether-mailer/i.test(n))
            continue;
        if (!/dokploy/i.test(n))
            continue;
        resources.push({
            id: `network:${n}`,
            kind: "network",
            name: n,
            metadata: {},
            attributed: true,
        });
    }
    for (const v of args.volumes) {
        if (/aether-mailer/i.test(v))
            continue;
        if (!/dokploy/i.test(v))
            continue;
        resources.push({
            id: `volume:${v}`,
            kind: "volume",
            name: v,
            metadata: {},
            attributed: true,
        });
    }
    if (args.stoppedNames) {
        for (const n of args.stoppedNames) {
            const id = `app:${n}`;
            if (!stoppedIds.includes(id))
                stoppedIds.push(id);
        }
    }
    return {
        direction: args.direction,
        source: args.source,
        resources,
        unattributedCount: unattributed.length,
        stoppedResourceIds: [...new Set(stoppedIds)],
        collectedAt: new Date().toISOString(),
    };
}
export class DokploySourceAdapter {
    input;
    product = "dokploy";
    direction = "dokploy-to-aether-mailer";
    constructor(input) {
        this.input = input;
    }
    capabilities() {
        return DOKPLOY_SOURCE_CAPABILITIES;
    }
    async detect() {
        const has = (this.input?.containers ?? []).some((c) => /dokploy/i.test(c.name + (c.image ?? "") + c.labels));
        return {
            product: has ? "dokploy" : "unknown",
            version: "unknown",
            installationType: has ? "docker" : "unknown",
            confidence: has ? "high" : "low",
            evidence: has ? ["Docker metadata mentions dokploy"] : [],
        };
    }
    async inventory(detected) {
        return buildInventoryFromDockerMetadata({
            direction: "dokploy-to-aether-mailer",
            source: detected,
            containers: this.input?.containers ?? [],
            networks: this.input?.networks ?? [],
            volumes: this.input?.volumes ?? [],
        });
    }
}
export class AetherMailerDestinationAdapter {
    product = "aether-mailer";
    direction = "dokploy-to-aether-mailer";
    capabilities() {
        return AETHER_MAILER_DESTINATION_CAPABILITIES;
    }
    async verifyDestination() {
        return { ok: true, errors: [] };
    }
    async preview(inventory, compatibility) {
        return buildMigrationPlan(inventory, compatibility);
    }
    compatibility(inventory) {
        return buildCompatibilityReport(inventory, AETHER_MAILER_DESTINATION_CAPABILITIES);
    }
}
export class AetherMailerSourceAdapter {
    product = "aether-mailer";
    direction = "aether-mailer-to-dokploy";
    capabilities() {
        return AETHER_MAILER_SOURCE_CAPABILITIES;
    }
    async detect() {
        return {
            product: "aether-mailer",
            version: "unknown",
            installationType: "swarm",
            confidence: "medium",
            evidence: ["Aether Mailer source declared by caller"],
        };
    }
    async inventory(detected) {
        return {
            direction: "aether-mailer-to-dokploy",
            source: detected,
            resources: [],
            unattributedCount: 0,
            stoppedResourceIds: [],
            collectedAt: new Date().toISOString(),
        };
    }
}
export class DokployDestinationAdapter {
    targetVersion;
    product = "dokploy";
    direction = "aether-mailer-to-dokploy";
    constructor(targetVersion) {
        this.targetVersion = targetVersion;
    }
    capabilities() {
        return DOKPLOY_DESTINATION_CAPABILITIES;
    }
    async verifyDestination() {
        if (!this.targetVersion) {
            return { ok: false, errors: ["Target Dokploy version must be declared before export."] };
        }
        return { ok: true, errors: [] };
    }
    async preview(inventory, compatibility) {
        return buildMigrationPlan(inventory, compatibility);
    }
    compatibility(inventory) {
        return buildCompatibilityReport(inventory, DOKPLOY_DESTINATION_CAPABILITIES);
    }
}
