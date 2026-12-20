import { getRemoteDocker } from "../utils/servers/remote-docker.js";
export declare const GATEWAY_ERRORS_RESOURCE_NAME = "aether-mailer-gateway-errors";
export declare const GATEWAY_ERRORS_INTERNAL_PORT = 8080;
export declare const GATEWAY_ERRORS_NETWORK = "aether-mailer-network";
type Docker = Awaited<ReturnType<typeof getRemoteDocker>>;
export interface SetupGatewayErrorsOptions {
    serverId?: string;
    env?: Record<string, string | undefined>;
}
export declare const getGatewayErrorsImage: (docker: Docker, serverId: string | undefined, env: Record<string, string | undefined>) => Promise<string>;
export declare const buildGatewayErrorsEnv: (env?: Record<string, string | undefined>) => string[];
export declare const setupGatewayErrors: (options?: SetupGatewayErrorsOptions) => Promise<void>;
export {};
