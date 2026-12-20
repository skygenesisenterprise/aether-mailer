import { type TlsPlan } from "../tls/strategy.js";
import type { Domain } from "../../services/domain.js";
import type { ApplicationNested } from "../builders/index.js";
import type { FileConfig } from "./file-types.js";
export interface AuthDomainConfig {
    tlsPlan?: TlsPlan | null;
    authDomain: string;
    https: boolean;
    certificateType: "none" | "letsencrypt" | "custom";
    customCertResolver?: string | null;
}
export declare const forwardAuthMiddlewareName: (appName: string, uniqueConfigKey: number) => string;
export declare const createForwardAuthMiddleware: (app: ApplicationNested, domain: Domain) => Promise<void>;
export declare const removeForwardAuthMiddleware: (app: ApplicationNested, uniqueConfigKey: number) => Promise<void>;
export declare const buildAuthDomainRouter: (cfg: AuthDomainConfig) => FileConfig;
export declare const authDomainConfigName = "forward-auth-domain";
export declare const manageForwardAuthDomain: (serverId: string | null, cfg: AuthDomainConfig) => Promise<void>;
export declare const removeForwardAuthDomain: (serverId: string | null) => Promise<void>;
