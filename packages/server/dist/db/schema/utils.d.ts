/**
 * Text column encrypted at rest (AES-256-GCM, key derived from
 * BETTER_AUTH_SECRET). Legacy plaintext values are passed through on read
 * and get encrypted the next time they are written.
 */
export declare const encryptedText: {
    (): import("drizzle-orm/pg-core").PgCustomColumnBuilder<{
        name: "";
        dataType: 'custom';
        columnType: 'PgCustomColumn';
        data: string;
        driverParam: string;
        enumValues: undefined;
    }>;
    <TConfig extends Record<string, any> & unknown>(fieldConfig?: TConfig | undefined): import("drizzle-orm/pg-core").PgCustomColumnBuilder<{
        name: "";
        dataType: 'custom';
        columnType: 'PgCustomColumn';
        data: string;
        driverParam: string;
        enumValues: undefined;
    }>;
    <TName extends string>(dbName: TName, fieldConfig?: unknown): import("drizzle-orm/pg-core").PgCustomColumnBuilder<{
        name: TName;
        dataType: 'custom';
        columnType: 'PgCustomColumn';
        data: string;
        driverParam: string;
        enumValues: undefined;
    }>;
};
/** App name: letters, numbers, dots, underscores, hyphens only (no spaces). Safe for shell/Docker. */
export declare const APP_NAME_REGEX: RegExp;
export declare const APP_NAME_MESSAGE = "App name can only contain letters, numbers, dots, underscores and hyphens";
/** Docker volume name: must start alphanumeric, then letters/numbers/._- only. Safe for shell. */
export declare const VOLUME_NAME_REGEX: RegExp;
export declare const VOLUME_NAME_MESSAGE = "Volume name must start with a letter or number and contain only letters, numbers, dots, underscores and hyphens";
/** Database password: blocks shell-dangerous characters like $ ! ' " \ / and spaces. */
export declare const DATABASE_PASSWORD_REGEX: RegExp;
export declare const DATABASE_PASSWORD_MESSAGE = "Password contains invalid characters. Please avoid: $ ! ' \" \\ / and space characters for database compatibility";
export declare const generateAppName: (type: string) => string;
export declare const cleanAppName: (appName?: string) => string | undefined;
export declare const buildAppName: (type: string, baseAppName?: string) => string;
