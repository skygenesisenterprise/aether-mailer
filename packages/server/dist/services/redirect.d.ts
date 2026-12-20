import { type apiCreateRedirect, redirects } from "../db/schema/index.js";
import type { z } from "zod";
export type Redirect = typeof redirects.$inferSelect;
export declare const findRedirectById: (redirectId: string) => Promise<{
    applicationId: string;
    createdAt: string;
    permanent: boolean;
    redirectId: string;
    regex: string;
    replacement: string;
    uniqueConfigKey: number;
}>;
export declare const createRedirect: (redirectData: z.infer<typeof apiCreateRedirect>) => Promise<boolean>;
export declare const removeRedirectById: (redirectId: string) => Promise<{
    applicationId: string;
    createdAt: string;
    permanent: boolean;
    redirectId: string;
    regex: string;
    replacement: string;
    uniqueConfigKey: number;
}>;
export declare const updateRedirectById: (redirectId: string, redirectData: Partial<Redirect>) => Promise<{
    redirectId: string;
    regex: string;
    replacement: string;
    permanent: boolean;
    uniqueConfigKey: number;
    createdAt: string;
    applicationId: string;
}>;
