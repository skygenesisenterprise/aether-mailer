import { type CompleteTemplate, type TemplateMetadata } from "./github.js";
export type { CompleteTemplate, TemplateMetadata };
export declare const LOCAL_LOGO_ROUTE = "/api/templates";
export declare function getTemplatesSource(baseUrl?: string): "local" | "remote";
export declare function getTemplatesLogoBaseUrl(baseUrl?: string): string;
export declare function resolveTemplatesList(baseUrl?: string): Promise<TemplateMetadata[]>;
export declare function resolveTemplateFiles(templateId: string, baseUrl?: string): Promise<{
    config: CompleteTemplate;
    dockerCompose: string;
}>;
export declare function resolveTemplateLogo(templateId: string, baseUrl?: string): Promise<string | null>;
