import { z } from "zod";
export declare const apiTransferService: z.ZodObject<{
    serviceType: z.ZodEnum<{
        application: "application";
        compose: "compose";
        "game-server": "game-server";
        libsql: "libsql";
        mariadb: "mariadb";
        mongo: "mongo";
        mysql: "mysql";
        postgres: "postgres";
        redis: "redis";
    }>;
    serviceId: z.ZodString;
    targetServerId: z.ZodNullable<z.ZodString>;
    removeSourceData: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
