import { db } from "../db/index.js";
import { gitForgeConnection, gitProvider } from "../db/schema/index.js";
import { gitForgeProviderTypes, } from "../utils/providers/index.js";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
/** Forges stored in `git_forge_connection`, as a lookup for runtime checks. */
const forgeTypes = new Set(gitForgeProviderTypes);
export const isGitForgeProviderType = (value) => forgeTypes.has(value);
/** Cleans empty strings so a blank form field is stored as `null`, not `""`. */
const toRow = (input) => ({
    baseUrl: input.baseUrl?.trim() || null,
    internalUrl: input.internalUrl?.trim() || null,
    namespace: input.namespace?.trim() || null,
    region: input.region?.trim() || null,
    project: input.project?.trim() || null,
    location: input.location?.trim() || null,
    authMode: input.authMode?.trim() || "token",
    username: input.username?.trim() || null,
    email: input.email?.trim() || null,
    accessToken: input.accessToken?.trim() || null,
    refreshToken: input.refreshToken?.trim() || null,
    clientSecret: input.clientSecret?.trim() || null,
});
/**
 * Creates the provider row and its forge credentials in one transaction.
 *
 * The provider row is what applications reference, so it must never exist
 * without credentials: a half-created connection would show up as
 * "needs authorization" for no reason.
 */
export const createGitForgeConnection = async (providerType, input, organizationId, userId) => {
    if (!isGitForgeProviderType(providerType)) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: `"${providerType}" is not stored as a normalized forge connection`,
        });
    }
    return await db.transaction(async (tx) => {
        const provider = await tx
            .insert(gitProvider)
            .values({
            providerType,
            organizationId,
            userId,
            name: input.name,
        })
            .returning()
            .then((rows) => rows[0]);
        if (!provider) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the Git provider",
            });
        }
        const forge = await tx
            .insert(gitForgeConnection)
            .values({ ...toRow(input), gitProviderId: provider.gitProviderId })
            .returning()
            .then((rows) => rows[0]);
        if (!forge) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Error creating the forge credentials",
            });
        }
        return {
            gitProviderId: provider.gitProviderId,
            gitForgeConnectionId: forge.gitForgeConnectionId,
            providerType,
        };
    });
};
export const findGitForgeConnectionById = async (gitForgeConnectionId) => {
    const forge = await db.query.gitForgeConnection.findFirst({
        where: eq(gitForgeConnection.gitForgeConnectionId, gitForgeConnectionId),
        with: { gitProvider: true },
    });
    if (!forge) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Git forge connection not found",
        });
    }
    return forge;
};
export const updateGitForgeConnection = async (gitForgeConnectionId, input) => {
    const updated = await db
        .update(gitForgeConnection)
        .set(input)
        .where(eq(gitForgeConnection.gitForgeConnectionId, gitForgeConnectionId))
        .returning()
        .then((rows) => rows[0]);
    if (!updated) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Git forge connection not found",
        });
    }
    return updated;
};
