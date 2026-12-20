export declare const GATEWAY_ERROR_CODES: readonly ["NP-1001", "NP-1002", "NP-1003", "NP-1004", "NP-1033", "NP-1052", "NP-1503", "NP-1999"];
export type GatewayErrorCode = (typeof GATEWAY_ERROR_CODES)[number];
export interface GatewayErrorDefinition {
    code: GatewayErrorCode;
    httpStatus: number;
    category: "routing" | "availability" | "connectivity" | "maintenance" | "fallback";
    title: string;
    description: string;
    visitorGuidance: string;
    operatorGuidance: string;
    retryable: boolean;
    docsPath?: string;
}
export declare const GATEWAY_ERRORS: Record<GatewayErrorCode, GatewayErrorDefinition>;
export declare const getGatewayErrorByCode: (code: string | null | undefined) => GatewayErrorDefinition | null;
export declare const getDefaultGatewayError: (httpStatus: number) => GatewayErrorDefinition;
export declare const resolveGatewayError: (httpStatus: number, requestedCode?: string | null) => GatewayErrorDefinition;
