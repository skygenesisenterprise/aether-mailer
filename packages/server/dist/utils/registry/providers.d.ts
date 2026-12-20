/**
 * Provider descriptors for Container Registries.
 *
 * A descriptor is presentation and defaults only: which endpoint a provider
 * exposes, which authentication it accepts, and which capabilities it adds on
 * top of the OCI Distribution API baseline. Every provider is served by the same
 * generic OCI adapter, so supporting a new registry never means writing a new
 * adapter — which is what keeps the catalogue from becoming a hardcoded vendor
 * list.
 */
import { type RegistryAuthMethod, type RegistryCapabilityMatrix, type RegistryProviderCategory, type RegistryProviderType } from "./types.js";
export interface RegistryProviderDescriptor {
    providerType: RegistryProviderType;
    label: string;
    category: RegistryProviderCategory;
    description: string;
    /** Fixed endpoint, when the provider has exactly one. */
    endpoint?: string;
    /** Hint for endpoints that depend on the account, region or instance. */
    endpointPlaceholder?: string;
    /** Authentication transports the provider accepts. */
    authMethods: RegistryAuthMethod[];
    defaultAuthMethod: RegistryAuthMethod;
    /** What the "namespace" field means for this provider, if anything. */
    namespaceLabel?: string;
    namespacePlaceholder?: string;
    /** Default image prefix written into applications, e.g. `ghcr.io/acme`. */
    imagePrefixTemplate?: string;
    /** Capabilities this provider adds on top of the OCI baseline. */
    capabilities: RegistryCapabilityMatrix;
    docsUrl?: string;
}
export declare const registryProviderDescriptors: RegistryProviderDescriptor[];
/**
 * The universal fallback. Any OCI-compatible endpoint works through it, so an
 * unknown provider type still resolves to something usable.
 */
export declare const registryProviderDescriptor: (providerType: RegistryProviderType) => RegistryProviderDescriptor;
/**
 * Fills the `{placeholder}` tokens of an image prefix template. Kept here so
 * the Console and the server derive the same prefix for a given registry.
 */
export declare const buildImagePrefix: (input: {
    providerType: RegistryProviderType;
    endpoint: string;
    namespace?: string | null;
}) => string;
