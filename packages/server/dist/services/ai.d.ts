import { ai } from "../db/schema/index.js";
import { aiCustomProviderSchema } from "../db/schema/ai.js";
import { type AiCapabilities } from "../utils/ai/contracts.js";
import { type AiConnectionTestResult, type AiModelInfo } from "../utils/ai/runtime.js";
import { z } from "zod";
interface SuggestionItem {
    id: string;
    name: string;
    shortDescription: string;
    description: string;
}
interface DockerOutput {
    dockerCompose: string;
    envVariables: Array<{
        name: string;
        value: string;
    }>;
    domains: Array<{
        host: string;
        port: number;
        serviceName: string;
    }>;
    configFiles?: Array<{
        content: string;
        filePath: string;
    }> | null;
}
export declare const getAiSettingsByOrganizationId: (organizationId: string) => Promise<{
    aiId: string;
    apiKey: string;
    apiUrl: string;
    createdAt: string;
    isEnabled: boolean;
    lastTestLatencyMs: number | null;
    lastTestMessage: string | null;
    lastTestStatus: string | null;
    lastTestedAt: string | null;
    model: string;
    name: string;
    organizationId: string;
    verifiedCapabilities: string | null;
}[]>;
export declare const getAiSettingById: (aiId: string) => Promise<{
    aiId: string;
    apiKey: string;
    apiUrl: string;
    createdAt: string;
    isEnabled: boolean;
    lastTestLatencyMs: number | null;
    lastTestMessage: string | null;
    lastTestStatus: string | null;
    lastTestedAt: string | null;
    model: string;
    name: string;
    organizationId: string;
    verifiedCapabilities: string | null;
}>;
/**
 * Load a configuration while enforcing the organization boundary. Every
 * mutation and every operation that uses a stored API key goes through this
 * helper instead of trusting an `aiId` sent by the client.
 */
export declare const findAiSettingById: (aiId: string, organizationId: string) => Promise<{
    aiId: string;
    apiKey: string;
    apiUrl: string;
    createdAt: string;
    isEnabled: boolean;
    lastTestLatencyMs: number | null;
    lastTestMessage: string | null;
    lastTestStatus: string | null;
    lastTestedAt: string | null;
    model: string;
    name: string;
    organizationId: string;
    verifiedCapabilities: string | null;
}>;
export type AiTestStatus = "success" | "error";
export interface AiSettingView {
    aiId: string;
    name: string;
    apiUrl: string;
    model: string;
    isEnabled: boolean;
    createdAt: string;
    hasApiKey: boolean;
    providerId: string;
    providerLabel: string;
    capabilities: AiCapabilities;
    verifiedCapabilities: Partial<AiCapabilities> | null;
    lastTestStatus: AiTestStatus | null;
    lastTestMessage: string | null;
    lastTestedAt: string | null;
    lastTestLatencyMs: number | null;
}
/** Strip secrets before an AI configuration leaves the server. */
export declare const toAiSettingView: (setting: typeof ai.$inferSelect) => AiSettingView;
type AiCustomProvider = z.infer<typeof aiCustomProviderSchema>;
export declare const getCustomAiProviders: (organizationId: string) => Promise<{
    name: string;
    apiUrl: string;
}[]>;
export declare const saveCustomAiProviders: (organizationId: string, providers: AiCustomProvider[]) => Promise<{
    name: string;
    apiUrl: string;
}[]>;
interface SaveAiSettingsInput {
    aiId?: string;
    name?: string;
    apiUrl?: string;
    apiKey?: string;
    model?: string;
    isEnabled?: boolean;
}
export declare const saveAiSettings: (organizationId: string, settings: SaveAiSettingsInput) => Promise<import("postgres").RowList<never[]>>;
export declare const deleteAiSettings: (aiId: string, organizationId: string) => Promise<import("postgres").RowList<never[]>>;
export declare const getAiModelsForSetting: ({ aiId, organizationId, apiUrl, apiKey, }: {
    aiId?: string;
    organizationId: string;
    apiUrl?: string;
    apiKey?: string;
}) => Promise<AiModelInfo[]>;
export declare const testAiConnectionForSetting: ({ aiId, organizationId, apiUrl, apiKey, model, }: {
    aiId?: string;
    organizationId: string;
    apiUrl?: string;
    apiKey?: string;
    model: string;
}) => Promise<AiConnectionTestResult>;
interface Props {
    organizationId: string;
    aiId: string;
    input: string;
    serverId?: string | undefined;
}
export declare const suggestVariants: ({ organizationId, aiId, input, serverId, }: Props) => Promise<(SuggestionItem & DockerOutput)[]>;
export {};
