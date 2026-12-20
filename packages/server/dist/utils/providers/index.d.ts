import type { gitProvider } from "../../db/schema/index.js";
import { type GitProviderAdapter, type GitProviderCapabilityMatrix, type GitProviderType } from "./types.js";
export type GitProviderRow = typeof gitProvider.$inferSelect;
export declare const getGitProviderAdapter: <C = unknown>(providerType: GitProviderType) => GitProviderAdapter<C>;
export declare const getGitProviderCapabilities: (providerType: GitProviderType) => GitProviderCapabilityMatrix;
/**
 * Providers that can be connected, with what each of them supports. The settings
 * page renders this even before a provider exists, so a user can see whether
 * their Git host is usable before filling in a form.
 */
export interface GitProviderDescriptor {
    providerType: GitProviderType;
    label: string;
    capabilities: GitProviderCapabilityMatrix;
    /** Requires an application install or an OAuth grant instead of a token. */
    requiresAppAuthorization: boolean;
}
export declare const gitProviderLabels: Record<GitProviderType, string>;
export declare const listGitProviderDescriptors: () => GitProviderDescriptor[];
export * from "./types.js";
