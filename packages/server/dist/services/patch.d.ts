import { type apiCreatePatch, patch } from "../db/schema/index.js";
import type { z } from "zod";
export type Patch = typeof patch.$inferSelect;
export declare const createPatch: (input: z.infer<typeof apiCreatePatch>) => Promise<{
    applicationId: string | null;
    composeId: string | null;
    content: string;
    createdAt: string;
    enabled: boolean;
    filePath: string;
    patchId: string;
    type: "create" | "delete" | "update";
    updatedAt: string | null;
}>;
export declare const findPatchById: (patchId: string) => Promise<{
    applicationId: string | null;
    composeId: string | null;
    content: string;
    createdAt: string;
    enabled: boolean;
    filePath: string;
    patchId: string;
    type: "create" | "delete" | "update";
    updatedAt: string | null;
}>;
export declare const findPatchesByEntityId: (id: string, type: "application" | "compose") => Promise<{
    applicationId: string | null;
    composeId: string | null;
    content: string;
    createdAt: string;
    enabled: boolean;
    filePath: string;
    patchId: string;
    type: "create" | "delete" | "update";
    updatedAt: string | null;
}[]>;
export declare const findPatchByFilePath: (filePath: string, id: string, type: "application" | "compose") => Promise<{
    applicationId: string | null;
    composeId: string | null;
    content: string;
    createdAt: string;
    enabled: boolean;
    filePath: string;
    patchId: string;
    type: "create" | "delete" | "update";
    updatedAt: string | null;
} | undefined>;
export declare const updatePatch: (patchId: string, data: Partial<Patch>) => Promise<{
    patchId: string;
    type: "create" | "delete" | "update";
    filePath: string;
    enabled: boolean;
    content: string;
    createdAt: string;
    updatedAt: string | null;
    applicationId: string | null;
    composeId: string | null;
} | undefined>;
export declare const deletePatch: (patchId: string) => Promise<{
    applicationId: string | null;
    composeId: string | null;
    content: string;
    createdAt: string;
    enabled: boolean;
    filePath: string;
    patchId: string;
    type: "create" | "delete" | "update";
    updatedAt: string | null;
} | undefined>;
export declare const markPatchForDeletion: (filePath: string, entityId: string, entityType: "application" | "compose") => Promise<{
    patchId: string;
    type: "create" | "delete" | "update";
    filePath: string;
    enabled: boolean;
    content: string;
    createdAt: string;
    updatedAt: string | null;
    applicationId: string | null;
    composeId: string | null;
} | undefined>;
interface ApplyPatchesOptions {
    id: string;
    type: "application" | "compose";
    serverId: string | null;
}
export declare const generateApplyPatchesCommand: ({ id, type, serverId, }: ApplyPatchesOptions) => Promise<string>;
export {};
