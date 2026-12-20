import type { CompleteTemplate, TemplateMetadata } from "./github.js";
/**
 * Returns the local blueprints directory when this process runs against a
 * checkout of the repo (local development), otherwise null so callers fall
 * back to the remote gallery.
 */
export declare function getLocalBlueprintsDir(): string | null;
export declare function isLocalTemplatesEnabled(): boolean;
export declare function listLocalTemplates(): TemplateMetadata[];
export declare function readLocalTemplateFiles(templateId: string): {
    config: CompleteTemplate;
    dockerCompose: string;
};
export declare function readLocalTemplateLogo(templateId: string): string | null;
export declare function getLocalTemplateLogoPath(templateId: string): {
    path: string;
    mimeType: string;
} | null;
