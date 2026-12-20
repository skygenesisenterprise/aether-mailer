type DatabaseType = "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis";
export declare const rebuildDatabase: (databaseId: string, type: DatabaseType) => Promise<void>;
export {};
