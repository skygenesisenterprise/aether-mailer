/**
 * Shared AI contracts.
 *
 * A provider describes *how* Aether Mailer reaches a model endpoint. A model is an
 * identifier exposed by that endpoint. Capabilities describe what the adapter
 * knows about the protocol, not what every model served by it can do — an
 * `unknown` capability must never be presented as guaranteed.
 *
 * Keep this module free of Node-only imports: the settings UI imports the
 * preset list and labels from here so both sides share one source of truth.
 */
export declare const AI_CAPABILITY_KEYS: readonly ["text", "streaming", "structuredOutput", "toolCalling", "embeddings"];
export type AiCapabilityKey = (typeof AI_CAPABILITY_KEYS)[number];
/**
 * - `supported`: declared by the adapter and safe to rely on for this endpoint.
 * - `unsupported`: the adapter cannot provide it.
 * - `unknown`: the endpoint may support it, but Aether Mailer has not verified it.
 */
export type AiCapabilitySupport = "supported" | "unsupported" | "unknown";
export type AiCapabilities = Record<AiCapabilityKey, AiCapabilitySupport>;
export interface AiCapabilityMeta {
    label: string;
    description: string;
}
export declare const AI_CAPABILITY_META: Record<AiCapabilityKey, AiCapabilityMeta>;
export declare const AI_CAPABILITY_ORDER: readonly ["text", "streaming", "structuredOutput", "toolCalling", "embeddings"];
export type AiProviderCategory = "cloud" | "gateway" | "self-hosted" | "custom";
export declare const AI_PROVIDER_CATEGORY_LABELS: Record<AiProviderCategory, string>;
export interface AiProviderPreset {
    id: string;
    name: string;
    apiUrl: string;
    category: AiProviderCategory;
    description: string;
    requiresApiKey: boolean;
    /** Whether the provider exposes an endpoint Aether Mailer can use to list models. */
    modelDiscovery: boolean;
    capabilities: AiCapabilities;
}
/**
 * Built-in presets. These are conveniences, not compatibility guarantees: a
 * provider may change its API, and self-hosted endpoints may only implement a
 * subset of the OpenAI protocol.
 */
export declare const AI_PROVIDER_PRESETS: readonly AiProviderPreset[];
export declare const AI_PROVIDER_IDS: readonly string[];
export declare const getAiProviderPreset: (providerId: string) => AiProviderPreset;
export declare const getAiProviderLabel: (providerId: string) => string;
export declare const getDeclaredAiCapabilities: (providerId: string) => AiCapabilities;
/**
 * Resolve a provider adapter from an API URL.
 *
 * Matching is done on the parsed hostname instead of `String.includes`, so a
 * lookalike domain such as `api.openai.com.example.net` is treated as a custom
 * endpoint rather than being handed OpenAI-specific behaviour.
 */
export declare const resolveAiProviderId: (apiUrl: string) => string;
/**
 * Model-level refinement of the adapter's declared capabilities. Model names
 * are heuristics only; a successful connection test is what marks text as
 * verified. Unknowns remain unknown on purpose.
 */
export declare const getModelCapabilities: (providerId: string, model: string) => AiCapabilities;
export declare const getCapabilityWarnings: (capabilities: Partial<AiCapabilities>) => string[];
export declare const isAiCapabilitySupported: (capabilities: Partial<AiCapabilities>, key: AiCapabilityKey) => boolean;
export declare const isAiCapabilityKnown: (capabilities: Partial<AiCapabilities>, key: AiCapabilityKey) => boolean;
