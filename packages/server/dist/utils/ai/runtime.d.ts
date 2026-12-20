import { type AiCapabilities, type AiCapabilityKey } from "./contracts.js";
import { type Model, selectAIProvider } from "./select-ai-provider.js";
export declare const AI_MODEL_DISCOVERY_TIMEOUT_MS = 15000;
export declare const AI_GENERATION_TIMEOUT_MS = 45000;
export declare const AI_TEST_TIMEOUT_MS = 30000;
export type AiErrorCategory = "auth" | "quota" | "rate_limit" | "timeout" | "network" | "unsupported" | "invalid_request" | "provider_unavailable" | "unknown";
export declare class AiRuntimeError extends Error {
    readonly category: AiErrorCategory;
    readonly providerId: string;
    readonly retryable: boolean;
    readonly statusCode?: number;
    constructor({ category, message, providerId, retryable, statusCode, cause, }: {
        category: AiErrorCategory;
        message: string;
        providerId: string;
        retryable?: boolean;
        statusCode?: number;
        cause?: unknown;
    });
}
export declare const normalizeAiError: (error: unknown, { providerId, timeoutMs }?: {
    providerId?: string;
    timeoutMs?: number;
}) => AiRuntimeError;
/**
 * Validate an endpoint before Aether Mailer stores it or sends a request.
 *
 * Self-hosted installations legitimately target private networks and local
 * Ollama instances, so private ranges are allowed by default. Cloud must pass
 * `allowPrivateNetworks: false`. Cloud metadata and link-local addresses are
 * always blocked, whatever the deployment mode.
 *
 * This is a configuration-time guard; it does not resolve DNS. Reverse proxies
 * and network policies remain the enforcement point against DNS rebinding.
 */
export declare const validateAiEndpointUrl: (apiUrl: string, { allowPrivateNetworks }?: {
    allowPrivateNetworks?: boolean;
}) => URL;
export interface AiRuntimeConfig {
    apiUrl: string;
    apiKey: string;
}
export interface AiRuntime {
    providerId: string;
    providerLabel: string;
    capabilities: AiCapabilities;
    model: (modelId: string) => ReturnType<ReturnType<typeof selectAIProvider>>;
}
export declare const createAiRuntime: (config: AiRuntimeConfig, { allowPrivateNetworks }?: {
    allowPrivateNetworks?: boolean;
}) => AiRuntime;
export declare const assertCapability: (capabilities: Partial<AiCapabilities>, capability: AiCapabilityKey, providerLabel: string) => void;
export interface AiModelInfo extends Model {
    capabilities: AiCapabilities;
}
/**
 * Discover models from the provider endpoint when the API supports it.
 * Providers without a discovery endpoint return a curated list instead.
 */
export declare const discoverAiModels: (config: AiRuntimeConfig, options?: {
    allowPrivateNetworks?: boolean;
    timeoutMs?: number;
}) => Promise<AiModelInfo[]>;
export interface AiExecutionMetadata {
    providerId: string;
    providerLabel: string;
    model: string;
    durationMs: number;
    usage?: {
        inputTokens?: number;
        outputTokens?: number;
        totalTokens?: number;
    };
}
export interface AiTextResult {
    text: string;
    metadata: AiExecutionMetadata;
}
/**
 * Generate text through the shared runtime. Callers pass an endpoint + model,
 * never a provider-specific client.
 */
export declare const generateAiText: ({ config, model, prompt, timeoutMs, maxRetries, allowPrivateNetworks, }: {
    config: AiRuntimeConfig;
    model: string;
    prompt: string;
    timeoutMs?: number;
    maxRetries?: number;
    allowPrivateNetworks?: boolean;
}) => Promise<AiTextResult>;
/**
 * Structured output wrapper used by AI features that validate JSON (for
 * example Compose suggestions). The provider must support structured output;
 * unknown support is allowed to try, and a clear runtime error is returned if
 * the provider rejects it.
 */
export declare const generateAiStructured: <T>({ config, model, prompt, schema, timeoutMs, allowPrivateNetworks, }: {
    config: AiRuntimeConfig;
    model: string;
    prompt: string;
    schema: unknown;
    timeoutMs?: number;
    allowPrivateNetworks?: boolean;
}) => Promise<{
    output: T;
    metadata: AiExecutionMetadata;
}>;
export interface AiConnectionTestResult {
    success: true;
    message: string;
    providerId: string;
    providerLabel: string;
    model: string;
    latencyMs: number;
    capabilities: AiCapabilities;
    verifiedCapabilities: Partial<AiCapabilities>;
    warnings: string[];
}
/**
 * Test a provider/model couple with a tiny generation call. A successful call
 * verifies text generation only; the other capabilities stay declared/unknown.
 */
export declare const testAiConnection: ({ config, model, timeoutMs, allowPrivateNetworks, }: {
    config: AiRuntimeConfig;
    model: string;
    timeoutMs?: number;
    allowPrivateNetworks?: boolean;
}) => Promise<AiConnectionTestResult>;
