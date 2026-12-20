import { type GitProviderRepositoryRef } from "./types.js";
/**
 * Small HTTP helpers shared by the forge adapters added for issue #165.
 *
 * They exist so each adapter only describes its own dialect (paths, field
 * names) and not the transport: timeout, error mapping and Gerrit's `)]}'`
 * prefix are handled once. No token is ever put in an error message.
 */
export declare const trimTrailingSlash: (value: string) => string;
export declare const joinUrl: (base: string, path: string) => string;
interface ForgeRequestOptions {
    method?: "GET" | "POST";
    headers?: Record<string, string>;
    body?: string;
    /** Provider name used in error messages ("Gerrit", "Azure DevOps"). */
    label: string;
}
export declare const forgeFetchJson: <T>(url: string, { method, headers, body, label }: ForgeRequestOptions) => Promise<T>;
/**
 * Splits a normalized repository reference into the two coordinates almost
 * every forge API needs. `owner` means owner, project, collection or Gerrit
 * project depending on the vendor.
 */
export declare const splitRepository: (repository: GitProviderRepositoryRef, label: string) => {
    owner: string;
    name: string;
};
/** True when the error is a 404, so a lookup can answer `null` instead. */
export declare const forgeIsNotFound: (error: unknown) => boolean;
export {};
