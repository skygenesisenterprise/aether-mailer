import http, { type IncomingMessage, type ServerResponse } from "node:http";
import { type GatewayErrorPageConfig } from "./config.js";
export interface GatewayErrorLogRecord {
    event: "gateway_error";
    requestId: string;
    code: string;
    status: number;
    timestamp: string;
    method: string;
    path?: string;
}
export interface GatewayErrorHandlerOptions {
    env?: Record<string, string | undefined>;
    config?: GatewayErrorPageConfig;
    now?: () => Date;
    logger?: (record: GatewayErrorLogRecord) => void;
}
export declare const handleGatewayErrorRequest: (request: IncomingMessage, response: ServerResponse, options?: GatewayErrorHandlerOptions) => void;
export interface StartGatewayErrorsServerOptions {
    port?: number;
    host?: string;
    env?: Record<string, string | undefined>;
    config?: GatewayErrorPageConfig;
    now?: () => Date;
    logger?: (record: GatewayErrorLogRecord) => void;
}
export declare const startGatewayErrorsServer: (options?: StartGatewayErrorsServerOptions) => http.Server<typeof IncomingMessage, typeof ServerResponse>;
