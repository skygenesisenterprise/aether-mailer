export declare const listSsoProvidersForOrg: (organizationId: string) => Promise<{
    domain: string;
    issuer: string;
    providerId: string;
}[]>;
export declare const getDomainSsoStatus: (ctx: {
    session: {
        activeOrganizationId: string;
    };
}, domainId: string) => Promise<{
    enabled: boolean;
}>;
export declare const getForwardAuthSettings: (serverId: string | null) => Promise<{
    authDomain: string;
    baseDomain: string;
    certificateType: "custom" | "letsencrypt" | "none";
    createdAt: string;
    customCertResolver: string | null;
    forwardAuthSettingsId: string;
    https: boolean;
    providerId: string | null;
    serverId: string | null;
    tlsPlan: import("../../index.js").TlsPlan | null;
} | undefined>;
export declare const setForwardAuthSettings: (input: {
    organizationId: string;
    serverId: string | null;
    authDomain: string;
    https: boolean;
    certificateType: "none" | "letsencrypt" | "custom";
    customCertResolver?: string | null;
}) => Promise<{
    callbackUrl: string;
}>;
export declare const removeForwardAuthSettings: (serverId: string | null) => Promise<{
    readonly ok: true;
}>;
export declare const deployForwardAuthOnServer: (input: {
    serverId?: string;
    providerId: string;
    organizationId: string;
}) => Promise<{
    readonly ok: true;
}>;
export declare const getForwardAuthServerStatus: (organizationId: string) => Promise<{
    serverId: string | null;
    name: string;
    ipAddress: string | null;
    status: "running" | "stopped" | "unknown";
    authDomain: string | null;
    https: boolean;
    certificateType: "custom" | "letsencrypt" | "none";
    customCertResolver: string | null;
    callbackUrl: string | null;
}[]>;
export declare const removeForwardAuthProxy: (serverId: string | null) => Promise<{
    readonly ok: true;
}>;
export declare const assertApplicationDomainAccess: (ctx: {
    session: {
        activeOrganizationId: string;
    };
}, domainId: string, action: "create" | "delete") => Promise<{
    application: {
        appName: string;
        applicationId: string;
        name: string;
    } | null;
    applicationId: string | null;
    certificateType: "custom" | "letsencrypt" | "none";
    cloudManaged: boolean;
    composeId: string | null;
    createdAt: string;
    customCertResolver: string | null;
    customEntrypoint: string | null;
    domainId: string;
    domainType: "application" | "compose" | "preview" | null;
    enabled: boolean;
    forwardAuthEnabled: boolean;
    host: string;
    https: boolean;
    internalPath: string | null;
    middlewares: string[] | null;
    path: string | null;
    port: number | null;
    previewDeploymentId: string | null;
    serviceName: string | null;
    stripPath: boolean;
    tlsPlan: import("../../index.js").TlsPlan | null;
    uniqueConfigKey: number;
}>;
export declare const enableForwardAuthOnDomain: (input: {
    domainId: string;
}) => Promise<{
    readonly ok: true;
}>;
export declare const disableForwardAuthOnDomain: (input: {
    domainId: string;
}) => Promise<{
    readonly ok: true;
}>;
