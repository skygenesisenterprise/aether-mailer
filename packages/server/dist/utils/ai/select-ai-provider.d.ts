/**
 * Provider detection is hosted in the shared contracts so the UI and the
 * runtime agree on what a given endpoint represents.
 */
export declare function getProviderName(apiUrl: string): string;
export declare function selectAIProvider(config: {
    apiUrl: string;
    apiKey: string;
}): import("@ai-sdk/anthropic").AnthropicProvider | import("@ai-sdk/azure").AzureOpenAIProvider | import("@ai-sdk/cohere").CohereProvider | import("@ai-sdk/mistral").MistralProvider | import("ai-sdk-ollama").OllamaProvider | import("@ai-sdk/openai-compatible").OpenAICompatibleProvider<string, string, string, string> | import("@ai-sdk/openai").OpenAIProvider;
export declare const getProviderHeaders: (apiUrl: string, apiKey: string) => Record<string, string>;
export interface Model {
    id: string;
    object: string;
    created: number;
    owned_by: string;
}
