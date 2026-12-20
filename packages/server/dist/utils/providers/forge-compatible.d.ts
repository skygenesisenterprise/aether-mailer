import { type GitForgeConnectionConfig, type GitProviderAdapter, type GitProviderType } from "./types.js";
export interface ForgeCompatibleOptions {
    providerType: GitProviderType;
    /** SaaS endpoint of the forge, used when the connection stores none. */
    defaultUrl: string;
    label: string;
}
export declare const createForgeCompatibleAdapter: ({ providerType, defaultUrl, label, }: ForgeCompatibleOptions) => GitProviderAdapter<GitForgeConnectionConfig>;
