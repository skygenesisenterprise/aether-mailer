import type { FileConfig } from "./file-types.js";
export interface TraefikConfigIssue {
    code: string;
    message: string;
    path?: string;
}
export interface TraefikConfigValidation {
    ok: boolean;
    errors: TraefikConfigIssue[];
    config?: FileConfig;
}
/**
 * Reserved for future semantic checks that have static configuration context.
 * Present so callers can pass what they know without changing the signature
 * when those checks are added.
 */
export interface TraefikValidationOptions {
    entryPoints?: readonly string[];
    certResolvers?: readonly string[];
}
export declare const formatConfigIssues: (errors: TraefikConfigIssue[]) => string;
export declare function validateTraefikConfig(input: unknown, _options?: TraefikValidationOptions): TraefikConfigValidation;
export declare function parseAndValidateTraefikYaml(content: string, options?: TraefikValidationOptions): TraefikConfigValidation;
export declare function assertValidTraefikConfig(input: unknown, options?: TraefikValidationOptions): FileConfig;
