import { type apiCreateSshKey, type apiFindOneSshKey, type apiRemoveSshKey, type apiUpdateSshKey } from "../db/schema/index.js";
import type { z } from "zod";
export declare const createSshKey: (input: z.infer<typeof apiCreateSshKey>) => Promise<void>;
export declare const removeSSHKeyById: (sshKeyId: z.infer<typeof apiRemoveSshKey>["sshKeyId"]) => Promise<{
    createdAt: string;
    description: string | null;
    lastUsedAt: string | null;
    name: string;
    organizationId: string;
    privateKey: string;
    publicKey: string;
    sshKeyId: string;
} | undefined>;
export declare const updateSSHKeyById: ({ sshKeyId, ...input }: z.infer<typeof apiUpdateSshKey>) => Promise<{
    sshKeyId: string;
    privateKey: string;
    publicKey: string;
    name: string;
    description: string | null;
    createdAt: string;
    lastUsedAt: string | null;
    organizationId: string;
} | undefined>;
export declare const findSSHKeyById: (sshKeyId: z.infer<typeof apiFindOneSshKey>["sshKeyId"]) => Promise<{
    createdAt: string;
    description: string | null;
    lastUsedAt: string | null;
    name: string;
    organizationId: string;
    privateKey: string;
    publicKey: string;
    sshKeyId: string;
}>;
