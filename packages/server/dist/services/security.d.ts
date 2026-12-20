import { type apiCreateSecurity, security } from "../db/schema/index.js";
import type { z } from "zod";
export type Security = typeof security.$inferSelect;
export declare const findSecurityById: (securityId: string) => Promise<{
    applicationId: string;
    createdAt: string;
    password: string;
    securityId: string;
    username: string;
}>;
export declare const createSecurity: (data: z.infer<typeof apiCreateSecurity>) => Promise<void>;
export declare const deleteSecurityById: (securityId: string) => Promise<{
    applicationId: string;
    createdAt: string;
    password: string;
    securityId: string;
    username: string;
}>;
export declare const updateSecurityById: (securityId: string, data: Partial<Security>) => Promise<void>;
