export interface GatewayErrorPageConfig {
    brandName: string;
    docsUrl: string | null;
    statusUrl: string | null;
    supportUrl: string | null;
    locale: string;
    isCloud: boolean;
}
export declare const safeHttpUrl: (value: string | null | undefined) => string | null;
export declare const getGatewayErrorPageConfig: (env?: Record<string, string | undefined>) => GatewayErrorPageConfig;
