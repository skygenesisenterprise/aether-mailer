import type { IncomingMessage } from "node:http";
declare const _auth: {
    handler: (request: Request) => Promise<Response>;
    createApiKey: import("better-auth").StrictEndpoint<"/api-key/create", {
        method: "POST";
        body: import("zod").ZodObject<{
            configId: import("zod").ZodOptional<import("zod").ZodString>;
            name: import("zod").ZodOptional<import("zod").ZodString>;
            expiresIn: import("zod").ZodDefault<import("zod").ZodNullable<import("zod").ZodOptional<import("zod").ZodNumber>>>;
            prefix: import("zod").ZodOptional<import("zod").ZodString>;
            remaining: import("zod").ZodDefault<import("zod").ZodNullable<import("zod").ZodOptional<import("zod").ZodNumber>>>;
            metadata: import("zod").ZodOptional<import("zod").ZodAny>;
            refillAmount: import("zod").ZodOptional<import("zod").ZodNumber>;
            refillInterval: import("zod").ZodOptional<import("zod").ZodNumber>;
            rateLimitTimeWindow: import("zod").ZodOptional<import("zod").ZodNumber>;
            rateLimitMax: import("zod").ZodOptional<import("zod").ZodNumber>;
            rateLimitEnabled: import("zod").ZodOptional<import("zod").ZodBoolean>;
            permissions: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodArray<import("zod").ZodString>>>;
            userId: import("zod").ZodOptional<import("zod").ZodCoercedString<unknown>>;
            organizationId: import("zod").ZodOptional<import("zod").ZodCoercedString<unknown>>;
        }, import("zod/v4/core").$strip>;
        metadata: {
            openapi: {
                description: string;
                responses: {
                    "200": {
                        description: string;
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object";
                                    properties: {
                                        id: {
                                            type: string;
                                            description: string;
                                        };
                                        createdAt: {
                                            type: string;
                                            format: string;
                                            description: string;
                                        };
                                        updatedAt: {
                                            type: string;
                                            format: string;
                                            description: string;
                                        };
                                        name: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        prefix: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        start: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        key: {
                                            type: string;
                                            description: string;
                                        };
                                        enabled: {
                                            type: string;
                                            description: string;
                                        };
                                        expiresAt: {
                                            type: string;
                                            format: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        referenceId: {
                                            type: string;
                                            description: string;
                                        };
                                        lastRefillAt: {
                                            type: string;
                                            format: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        lastRequest: {
                                            type: string;
                                            format: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        metadata: {
                                            type: string;
                                            nullable: boolean;
                                            additionalProperties: boolean;
                                            description: string;
                                        };
                                        rateLimitMax: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        rateLimitTimeWindow: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        remaining: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        refillAmount: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        refillInterval: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        rateLimitEnabled: {
                                            type: string;
                                            description: string;
                                        };
                                        requestCount: {
                                            type: string;
                                            description: string;
                                        };
                                        permissions: {
                                            type: string;
                                            nullable: boolean;
                                            additionalProperties: {
                                                type: string;
                                                items: {
                                                    type: string;
                                                };
                                            };
                                            description: string;
                                        };
                                    };
                                    required: string[];
                                };
                            };
                        };
                    };
                };
            };
        };
    }, {
        key: string;
        metadata: any;
        permissions: any;
        id: string;
        configId: string;
        name: string | null;
        start: string | null;
        prefix: string | null;
        referenceId: string;
        refillInterval: number | null;
        refillAmount: number | null;
        lastRefillAt: Date | null;
        enabled: boolean;
        rateLimitEnabled: boolean;
        rateLimitTimeWindow: number | null;
        rateLimitMax: number | null;
        requestCount: number;
        remaining: number | null;
        lastRequest: Date | null;
        expiresAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    registerSSOProvider: import("better-auth").StrictEndpoint<"/sso/register", {
        method: "POST";
        body: import("zod").ZodObject<{
            providerId: import("zod").ZodString;
            issuer: import("zod").ZodString;
            domain: import("zod").ZodString;
            oidcConfig: import("zod").ZodOptional<import("zod").ZodObject<{
                clientId: import("zod").ZodString;
                clientSecret: import("zod").ZodString;
                authorizationEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                tokenEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                userInfoEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                tokenEndpointAuthentication: import("zod").ZodOptional<import("zod").ZodEnum<{
                    client_secret_post: "client_secret_post";
                    client_secret_basic: "client_secret_basic";
                }>>;
                jwksEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                discoveryEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                skipDiscovery: import("zod").ZodOptional<import("zod").ZodBoolean>;
                scopes: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                pkce: import("zod").ZodOptional<import("zod").ZodDefault<import("zod").ZodBoolean>>;
                mapping: import("zod").ZodOptional<import("zod").ZodObject<{
                    id: import("zod").ZodString;
                    email: import("zod").ZodString;
                    emailVerified: import("zod").ZodOptional<import("zod").ZodString>;
                    name: import("zod").ZodString;
                    image: import("zod").ZodOptional<import("zod").ZodString>;
                    extraFields: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                }, import("zod/v4/core").$strip>>;
            }, import("zod/v4/core").$strip>>;
            samlConfig: import("zod").ZodOptional<import("zod").ZodObject<{
                entryPoint: import("zod").ZodString;
                cert: import("zod").ZodString;
                callbackUrl: import("zod").ZodString;
                audience: import("zod").ZodOptional<import("zod").ZodString>;
                idpMetadata: import("zod").ZodOptional<import("zod").ZodObject<{
                    metadata: import("zod").ZodOptional<import("zod").ZodString>;
                    entityID: import("zod").ZodOptional<import("zod").ZodString>;
                    cert: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                    isAssertionEncrypted: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    encPrivateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    encPrivateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                    singleSignOnService: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodObject<{
                        Binding: import("zod").ZodString;
                        Location: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                }, import("zod/v4/core").$strip>>;
                spMetadata: import("zod").ZodObject<{
                    metadata: import("zod").ZodOptional<import("zod").ZodString>;
                    entityID: import("zod").ZodOptional<import("zod").ZodString>;
                    binding: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                    isAssertionEncrypted: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    encPrivateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    encPrivateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>;
                wantAssertionsSigned: import("zod").ZodOptional<import("zod").ZodBoolean>;
                authnRequestsSigned: import("zod").ZodOptional<import("zod").ZodBoolean>;
                signatureAlgorithm: import("zod").ZodOptional<import("zod").ZodString>;
                digestAlgorithm: import("zod").ZodOptional<import("zod").ZodString>;
                identifierFormat: import("zod").ZodOptional<import("zod").ZodString>;
                privateKey: import("zod").ZodOptional<import("zod").ZodString>;
                decryptionPvk: import("zod").ZodOptional<import("zod").ZodString>;
                additionalParams: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                mapping: import("zod").ZodOptional<import("zod").ZodObject<{
                    id: import("zod").ZodString;
                    email: import("zod").ZodString;
                    emailVerified: import("zod").ZodOptional<import("zod").ZodString>;
                    name: import("zod").ZodString;
                    firstName: import("zod").ZodOptional<import("zod").ZodString>;
                    lastName: import("zod").ZodOptional<import("zod").ZodString>;
                    extraFields: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                }, import("zod/v4/core").$strip>>;
            }, import("zod/v4/core").$strip>>;
            organizationId: import("zod").ZodOptional<import("zod").ZodString>;
            overrideUserInfo: import("zod").ZodOptional<import("zod").ZodDefault<import("zod").ZodBoolean>>;
        }, import("zod/v4/core").$strip>;
        use: ((inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
            session: {
                session: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: string;
                    expiresAt: Date;
                    token: string;
                    ipAddress?: string | null | undefined;
                    userAgent?: string | null | undefined;
                };
                user: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    email: string;
                    emailVerified: boolean;
                    name: string;
                    image?: string | null | undefined;
                };
            };
        }>)[];
        metadata: {
            openapi: {
                operationId: string;
                summary: string;
                description: string;
                responses: {
                    "200": {
                        description: string;
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object";
                                    properties: {
                                        issuer: {
                                            type: string;
                                            format: string;
                                            description: string;
                                        };
                                        domain: {
                                            type: string;
                                            description: string;
                                        };
                                        domainVerified: {
                                            type: string;
                                            description: string;
                                        };
                                        domainVerificationToken: {
                                            type: string;
                                            description: string;
                                        };
                                        oidcConfig: {
                                            type: string;
                                            properties: {
                                                issuer: {
                                                    type: string;
                                                    format: string;
                                                    description: string;
                                                };
                                                pkce: {
                                                    type: string;
                                                    description: string;
                                                };
                                                clientId: {
                                                    type: string;
                                                    description: string;
                                                };
                                                clientSecret: {
                                                    type: string;
                                                    description: string;
                                                };
                                                authorizationEndpoint: {
                                                    type: string;
                                                    format: string;
                                                    nullable: boolean;
                                                    description: string;
                                                };
                                                discoveryEndpoint: {
                                                    type: string;
                                                    format: string;
                                                    description: string;
                                                };
                                                userInfoEndpoint: {
                                                    type: string;
                                                    format: string;
                                                    nullable: boolean;
                                                    description: string;
                                                };
                                                scopes: {
                                                    type: string;
                                                    items: {
                                                        type: string;
                                                    };
                                                    nullable: boolean;
                                                    description: string;
                                                };
                                                tokenEndpoint: {
                                                    type: string;
                                                    format: string;
                                                    nullable: boolean;
                                                    description: string;
                                                };
                                                tokenEndpointAuthentication: {
                                                    type: string;
                                                    enum: string[];
                                                    nullable: boolean;
                                                    description: string;
                                                };
                                                jwksEndpoint: {
                                                    type: string;
                                                    format: string;
                                                    nullable: boolean;
                                                    description: string;
                                                };
                                                mapping: {
                                                    type: string;
                                                    nullable: boolean;
                                                    properties: {
                                                        id: {
                                                            type: string;
                                                            description: string;
                                                        };
                                                        email: {
                                                            type: string;
                                                            description: string;
                                                        };
                                                        emailVerified: {
                                                            type: string;
                                                            nullable: boolean;
                                                            description: string;
                                                        };
                                                        name: {
                                                            type: string;
                                                            description: string;
                                                        };
                                                        image: {
                                                            type: string;
                                                            nullable: boolean;
                                                            description: string;
                                                        };
                                                        extraFields: {
                                                            type: string;
                                                            additionalProperties: {
                                                                type: string;
                                                            };
                                                            nullable: boolean;
                                                            description: string;
                                                        };
                                                    };
                                                    required: string[];
                                                };
                                            };
                                            required: string[];
                                            description: string;
                                        };
                                        organizationId: {
                                            type: string;
                                            nullable: boolean;
                                            description: string;
                                        };
                                        userId: {
                                            type: string;
                                            description: string;
                                        };
                                        providerId: {
                                            type: string;
                                            description: string;
                                        };
                                        redirectURI: {
                                            type: string;
                                            format: string;
                                            description: string;
                                        };
                                    };
                                    required: string[];
                                };
                            };
                        };
                    };
                };
            };
        };
    }, {
        redirectURI: string;
        oidcConfig: import("@better-auth/sso").OIDCConfig | null;
        samlConfig: import("@better-auth/sso").SAMLConfig | null;
    } & Omit<{
        issuer: string;
        oidcConfig?: import("@better-auth/sso").OIDCConfig | undefined;
        samlConfig?: import("@better-auth/sso").SAMLConfig | undefined;
        userId: string;
        providerId: string;
        organizationId?: string | undefined;
        domain: string;
    }, "oidcConfig" | "samlConfig">>;
    updateSSOProvider: import("better-auth").StrictEndpoint<"/sso/update-provider", {
        method: "POST";
        use: ((inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
            session: {
                session: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: string;
                    expiresAt: Date;
                    token: string;
                    ipAddress?: string | null | undefined;
                    userAgent?: string | null | undefined;
                };
                user: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    email: string;
                    emailVerified: boolean;
                    name: string;
                    image?: string | null | undefined;
                };
            };
        }>)[];
        body: import("zod").ZodObject<{
            issuer: import("zod").ZodOptional<import("zod").ZodString>;
            domain: import("zod").ZodOptional<import("zod").ZodString>;
            oidcConfig: import("zod").ZodOptional<import("zod").ZodObject<{
                clientId: import("zod").ZodOptional<import("zod").ZodString>;
                clientSecret: import("zod").ZodOptional<import("zod").ZodString>;
                authorizationEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                tokenEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                userInfoEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                tokenEndpointAuthentication: import("zod").ZodOptional<import("zod").ZodEnum<{
                    client_secret_post: "client_secret_post";
                    client_secret_basic: "client_secret_basic";
                }>>;
                jwksEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                discoveryEndpoint: import("zod").ZodOptional<import("zod").ZodURL>;
                scopes: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                pkce: import("zod").ZodOptional<import("zod").ZodBoolean>;
                overrideUserInfo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                mapping: import("zod").ZodOptional<import("zod").ZodObject<{
                    id: import("zod").ZodOptional<import("zod").ZodString>;
                    email: import("zod").ZodOptional<import("zod").ZodString>;
                    emailVerified: import("zod").ZodOptional<import("zod").ZodString>;
                    name: import("zod").ZodOptional<import("zod").ZodString>;
                    image: import("zod").ZodOptional<import("zod").ZodString>;
                    extraFields: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                }, import("zod/v4/core").$strip>>;
            }, import("zod/v4/core").$strip>>;
            samlConfig: import("zod").ZodOptional<import("zod").ZodObject<{
                entryPoint: import("zod").ZodOptional<import("zod").ZodString>;
                cert: import("zod").ZodOptional<import("zod").ZodString>;
                callbackUrl: import("zod").ZodOptional<import("zod").ZodString>;
                audience: import("zod").ZodOptional<import("zod").ZodString>;
                idpMetadata: import("zod").ZodOptional<import("zod").ZodObject<{
                    metadata: import("zod").ZodOptional<import("zod").ZodString>;
                    entityID: import("zod").ZodOptional<import("zod").ZodString>;
                    cert: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                    isAssertionEncrypted: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    encPrivateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    encPrivateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                    singleSignOnService: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodObject<{
                        Binding: import("zod").ZodString;
                        Location: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                }, import("zod/v4/core").$strip>>;
                spMetadata: import("zod").ZodOptional<import("zod").ZodObject<{
                    metadata: import("zod").ZodOptional<import("zod").ZodString>;
                    entityID: import("zod").ZodOptional<import("zod").ZodString>;
                    binding: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    privateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                    isAssertionEncrypted: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    encPrivateKey: import("zod").ZodOptional<import("zod").ZodString>;
                    encPrivateKeyPass: import("zod").ZodOptional<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                wantAssertionsSigned: import("zod").ZodOptional<import("zod").ZodBoolean>;
                authnRequestsSigned: import("zod").ZodOptional<import("zod").ZodBoolean>;
                signatureAlgorithm: import("zod").ZodOptional<import("zod").ZodString>;
                digestAlgorithm: import("zod").ZodOptional<import("zod").ZodString>;
                identifierFormat: import("zod").ZodOptional<import("zod").ZodString>;
                privateKey: import("zod").ZodOptional<import("zod").ZodString>;
                decryptionPvk: import("zod").ZodOptional<import("zod").ZodString>;
                additionalParams: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                mapping: import("zod").ZodOptional<import("zod").ZodObject<{
                    id: import("zod").ZodOptional<import("zod").ZodString>;
                    email: import("zod").ZodOptional<import("zod").ZodString>;
                    emailVerified: import("zod").ZodOptional<import("zod").ZodString>;
                    name: import("zod").ZodOptional<import("zod").ZodString>;
                    firstName: import("zod").ZodOptional<import("zod").ZodString>;
                    lastName: import("zod").ZodOptional<import("zod").ZodString>;
                    extraFields: import("zod").ZodOptional<import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodAny>>;
                }, import("zod/v4/core").$strip>>;
            }, import("zod/v4/core").$strip>>;
            providerId: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        metadata: {
            openapi: {
                operationId: string;
                summary: string;
                description: string;
                responses: {
                    "200": {
                        description: string;
                    };
                    "404": {
                        description: string;
                    };
                    "403": {
                        description: string;
                    };
                };
            };
        };
    }, {
        providerId: string;
        type: string;
        issuer: string;
        domain: string;
        organizationId: string | null;
        domainVerified: boolean;
        oidcConfig: {
            discoveryEndpoint: string;
            clientIdLastFour: string;
            pkce: boolean;
            authorizationEndpoint: string | undefined;
            tokenEndpoint: string | undefined;
            userInfoEndpoint: string | undefined;
            jwksEndpoint: string | undefined;
            scopes: string[] | undefined;
            tokenEndpointAuthentication: "client_secret_post" | "client_secret_basic" | undefined;
        } | undefined;
        samlConfig: {
            entryPoint: string;
            callbackUrl: string;
            audience: string | undefined;
            wantAssertionsSigned: boolean | undefined;
            authnRequestsSigned: boolean | undefined;
            identifierFormat: string | undefined;
            signatureAlgorithm: string | undefined;
            digestAlgorithm: string | undefined;
            certificate: {
                fingerprintSha256: string;
                notBefore: string;
                notAfter: string;
                publicKeyAlgorithm: string;
            } | {
                error: string;
            };
        } | undefined;
        spMetadataUrl: string;
    }>;
    generateSCIMToken: import("better-auth").StrictEndpoint<"/scim/generate-token", {
        method: "POST";
        body: import("zod").ZodObject<{
            providerId: import("zod").ZodString;
            organizationId: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strip>;
        metadata: {
            openapi: {
                summary: string;
                description: string;
                responses: {
                    "201": {
                        description: string;
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object";
                                    properties: {
                                        scimToken: {
                                            description: string;
                                            type: string;
                                        };
                                    };
                                };
                            };
                        };
                    };
                };
            };
        };
        use: ((inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
            session: {
                session: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: string;
                    expiresAt: Date;
                    token: string;
                    ipAddress?: string | null | undefined;
                    userAgent?: string | null | undefined;
                };
                user: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    email: string;
                    emailVerified: boolean;
                    name: string;
                    image?: string | null | undefined;
                };
            };
        }>)[];
    }, {
        scimToken: string;
    }>;
    listSCIMProviderConnections: import("better-auth").StrictEndpoint<"/scim/list-provider-connections", {
        method: "GET";
        use: ((inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
            session: {
                session: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: string;
                    expiresAt: Date;
                    token: string;
                    ipAddress?: string | null | undefined;
                    userAgent?: string | null | undefined;
                };
                user: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    email: string;
                    emailVerified: boolean;
                    name: string;
                    image?: string | null | undefined;
                };
            };
        }>)[];
        metadata: {
            openapi: {
                operationId: string;
                summary: string;
                description: string;
                responses: {
                    "200": {
                        description: string;
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object";
                                    properties: {
                                        providers: {
                                            type: string;
                                            items: {
                                                type: string;
                                                properties: {
                                                    id: {
                                                        type: string;
                                                    };
                                                    providerId: {
                                                        type: string;
                                                    };
                                                    organizationId: {
                                                        type: string;
                                                        nullable: boolean;
                                                    };
                                                };
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                };
            };
        };
    }, {
        providers: {
            id: string;
            providerId: string;
            organizationId: string | null;
        }[];
    }>;
    deleteSCIMProviderConnection: import("better-auth").StrictEndpoint<"/scim/delete-provider-connection", {
        method: "POST";
        use: ((inputContext: import("better-auth").MiddlewareInputContext<import("better-auth").MiddlewareOptions>) => Promise<{
            session: {
                session: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: string;
                    expiresAt: Date;
                    token: string;
                    ipAddress?: string | null | undefined;
                    userAgent?: string | null | undefined;
                };
                user: Record<string, any> & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    email: string;
                    emailVerified: boolean;
                    name: string;
                    image?: string | null | undefined;
                };
            };
        }>)[];
        body: import("zod").ZodObject<{
            providerId: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        metadata: {
            openapi: {
                operationId: string;
                summary: string;
                description: string;
                responses: {
                    "200": {
                        description: string;
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object";
                                    properties: {
                                        success: {
                                            type: string;
                                        };
                                    };
                                };
                            };
                        };
                    };
                    "404": {
                        description: string;
                    };
                    "403": {
                        description: string;
                    };
                };
            };
        };
    }, {
        success: boolean;
    }>;
};
export type AuthType = typeof _auth;
export declare const auth: AuthType;
/**
 * The API key a request authenticated with, when it authenticated with one.
 *
 * Only metadata is exposed (never `key`), and only because procedures such as
 * the CI/CD API need to know *which* credential was used and what it is scoped
 * to. A request authenticated with a session cookie has no `apiKey`.
 */
export interface RequestApiKey {
    id: string;
    name: string | null;
    prefix: string | null;
    metadata: string | null;
}
export declare const validateRequest: (request: IncomingMessage) => Promise<{
    session: null;
    user: null;
    apiKey: RequestApiKey | undefined;
} | {
    session: {
        userId: string;
        activeOrganizationId: string;
    };
    user: {
        id: string;
        name: string;
        email: string;
        emailVerified: boolean;
        image: string | null;
        createdAt: Date | null;
        updatedAt: Date;
        twoFactorEnabled: boolean | null;
        role: "admin" | "member" | "owner" | (string & {});
        ownerId: string;
    };
    apiKey: {
        id: string;
        name: string | null;
        prefix: string | null;
        metadata: string | null;
    };
} | {
    session: {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        expiresAt: Date;
        token: string;
        ipAddress?: string | null | undefined;
        userAgent?: string | null | undefined;
        activeOrganizationId?: string | null | undefined;
        impersonatedBy?: string | null | undefined;
    };
    user: {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        email: string;
        emailVerified: boolean;
        name: string;
        image?: string | null | undefined;
        allowImpersonation: boolean;
        banExpires?: Date | null | undefined;
        banReason?: string | null | undefined;
        banned: boolean | null | undefined;
        lastName: string | null | undefined;
        ownerId: string;
        role: string;
        twoFactorEnabled: boolean | null | undefined;
    };
    apiKey: RequestApiKey | undefined;
}>;
export {};
