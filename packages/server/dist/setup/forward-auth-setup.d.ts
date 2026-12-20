export declare const FORWARD_AUTH_SERVICE_NAME = "aether-mailer-forward-auth";
export declare const FORWARD_AUTH_PORT = 4180;
export interface ForwardAuthOidcConfig {
    clientId: string;
    clientSecret: string;
    issuer: string;
    scopes?: string[];
    skipDiscovery?: boolean;
}
export interface SetupForwardAuthOptions {
    serverId?: string;
    oidc: ForwardAuthOidcConfig;
    cookieSecret: string;
    authDomain: string;
    baseDomain: string;
    authDomainHttps?: boolean;
    emailDomains?: string[];
}
export declare const deriveBaseDomain: (authDomain: string) => string;
export declare const forwardAuthCallbackUrl: (authDomain: string, https: boolean) => string;
export declare const deriveCookieSecret: (salt: string) => string;
export declare const buildForwardAuthEnv: (options: SetupForwardAuthOptions) => string[];
export declare const setupForwardAuth: (options: SetupForwardAuthOptions) => Promise<void>;
export declare const removeForwardAuth: (serverId?: string) => Promise<void>;
export declare const isForwardAuthRunning: (serverId?: string) => Promise<boolean>;
