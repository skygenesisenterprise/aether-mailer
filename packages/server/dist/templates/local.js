import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parse } from "toml";
const META_FILE = "meta.json";
const CONFIG_FILE = "template.toml";
const COMPOSE_FILE = "docker-compose.yml";
const MAX_LOGO_SIZE = 2 * 1024 * 1024;
const LOGO_MIME_TYPES = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    svg: "image/svg+xml",
    webp: "image/webp",
    gif: "image/gif",
    ico: "image/x-icon",
};
/**
 * Walks up from the working directory until a `templates/blueprints` directory
 * is found, so the monorepo layout works whether we run from packages/server,
 * from apps/aether-mailer, or through the standalone esbuild bundle.
 *
 * In a production image only apps/aether-mailer artifacts are shipped (/app), so no
 * blueprints directory exists and callers keep using the remote gallery.
 */
function discoverBlueprintsDir() {
    let current = process.cwd();
    for (;;) {
        const candidate = path.join(current, "templates", "blueprints");
        if (existsSync(candidate)) {
            return candidate;
        }
        const parent = path.dirname(current);
        if (parent === current)
            return null;
        current = parent;
    }
}
let cachedDir;
/**
 * Returns the local blueprints directory when this process runs against a
 * checkout of the repo (local development), otherwise null so callers fall
 * back to the remote gallery.
 */
export function getLocalBlueprintsDir() {
    if (cachedDir !== undefined)
        return cachedDir;
    cachedDir = process.env.AETHER_MAILER_TEMPLATES_DIR
        ? path.resolve(process.env.AETHER_MAILER_TEMPLATES_DIR)
        : discoverBlueprintsDir();
    if (cachedDir && !existsSync(cachedDir)) {
        cachedDir = null;
    }
    return cachedDir;
}
export function isLocalTemplatesEnabled() {
    return getLocalBlueprintsDir() !== null;
}
function readTemplateMetadata(blueprintsDir, id) {
    const raw = readFileSync(path.join(blueprintsDir, id, META_FILE), "utf-8");
    const entry = JSON.parse(raw);
    return {
        id: entry.id,
        name: entry.name,
        description: entry.description,
        version: entry.version,
        logo: entry.logo,
        links: entry.links,
        tags: Array.isArray(entry.tags) ? entry.tags : [],
    };
}
export function listLocalTemplates() {
    const blueprintsDir = getLocalBlueprintsDir();
    if (!blueprintsDir)
        return [];
    const templates = [];
    for (const id of readdirSync(blueprintsDir, { withFileTypes: true })) {
        if (!id.isDirectory())
            continue;
        const templateDir = path.join(blueprintsDir, id.name);
        if (!existsSync(path.join(templateDir, META_FILE)) ||
            !existsSync(path.join(templateDir, CONFIG_FILE)) ||
            !existsSync(path.join(templateDir, COMPOSE_FILE))) {
            continue;
        }
        try {
            templates.push(readTemplateMetadata(blueprintsDir, id.name));
        }
        catch (error) {
            console.warn(`Skipping invalid local template "${id.name}":`, error);
        }
    }
    return templates.sort((a, b) => a.id.localeCompare(b.id));
}
export function readLocalTemplateFiles(templateId) {
    const blueprintsDir = getLocalBlueprintsDir();
    if (!blueprintsDir) {
        throw new Error("Local templates are not available");
    }
    const templateDir = resolveTemplateDir(templateId);
    const templateToml = readFileSync(path.join(templateDir, CONFIG_FILE), "utf-8");
    const dockerCompose = readFileSync(path.join(templateDir, COMPOSE_FILE), "utf-8");
    const config = parse(templateToml);
    return { config, dockerCompose };
}
export function readLocalTemplateLogo(templateId) {
    const blueprintsDir = getLocalBlueprintsDir();
    if (!blueprintsDir)
        return null;
    try {
        const metadata = readTemplateMetadata(blueprintsDir, templateId);
        if (!metadata.logo)
            return null;
        const logoPath = path.join(resolveTemplateDir(templateId), metadata.logo);
        const buffer = readFileSync(logoPath);
        if (buffer.length === 0 || buffer.length > MAX_LOGO_SIZE)
            return null;
        const extension = metadata.logo.split(".").pop()?.toLowerCase() ?? "";
        const mimeType = LOGO_MIME_TYPES[extension];
        if (!mimeType)
            return null;
        return `data:${mimeType};base64,${buffer.toString("base64")}`;
    }
    catch {
        return null;
    }
}
export function getLocalTemplateLogoPath(templateId) {
    const blueprintsDir = getLocalBlueprintsDir();
    if (!blueprintsDir)
        return null;
    try {
        const metadata = readTemplateMetadata(blueprintsDir, templateId);
        if (!metadata.logo)
            return null;
        const extension = metadata.logo.split(".").pop()?.toLowerCase() ?? "";
        const mimeType = LOGO_MIME_TYPES[extension];
        if (!mimeType)
            return null;
        return {
            path: path.join(resolveTemplateDir(templateId), metadata.logo),
            mimeType,
        };
    }
    catch {
        return null;
    }
}
/**
 * Guards against path traversal: the template id and logo always come from
 * meta.json inside the blueprints directory, so re-validate that the resolved
 * path stays inside it.
 */
function resolveTemplateDir(templateId) {
    const blueprintsDir = getLocalBlueprintsDir();
    if (!blueprintsDir) {
        throw new Error("Local templates are not available");
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(templateId) || templateId.includes("..")) {
        throw new Error(`Invalid template id: ${templateId}`);
    }
    const templateDir = path.join(blueprintsDir, templateId);
    if (path.dirname(templateDir) !== path.resolve(blueprintsDir)) {
        throw new Error(`Invalid template id: ${templateId}`);
    }
    return templateDir;
}
