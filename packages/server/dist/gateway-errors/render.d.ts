import type { GatewayErrorPageConfig } from "./config.js";
import type { GatewayErrorDefinition } from "./registry.js";
export interface RenderGatewayErrorOptions {
    error: GatewayErrorDefinition;
    requestId: string;
    timestamp: Date;
    config: GatewayErrorPageConfig;
}
export declare const renderGatewayErrorPage: ({ error, requestId, timestamp, config, }: RenderGatewayErrorOptions) => string;
export declare const renderFallbackGatewayErrorPage: () => string;
