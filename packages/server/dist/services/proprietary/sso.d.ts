export declare const getSSOProviders: () => Promise<{
    domain: string;
    id: string;
    issuer: string;
    oidcConfig: string | null;
    providerId: string;
    samlConfig: string | null;
}[]>;
export declare const requestToHeaders: (req: {
    headers?: Record<string, string | string[] | undefined>;
}) => Headers;
export declare const normalizeTrustedOrigin: (value: string) => string;
export declare const getOrganizationOwnerId: (organizationId: string) => Promise<string | null>;
