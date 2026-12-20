import { db } from "../db/index.js";
import { invitation, member, organization, user, } from "../db/schema/index.js";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { IS_CLOUD } from "../constants/index.js";
import { getWebServerSettings } from "./web-server-settings.js";
export const findUserById = async (userId) => {
    const userResult = await db.query.user.findFirst({
        where: eq(user.id, userId),
        // with: {
        // 	account: true,
        // },
    });
    if (!userResult) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "User not found",
        });
    }
    return userResult;
};
export const findOrganizationById = async (organizationId) => {
    const organizationResult = await db.query.organization.findFirst({
        where: eq(organization.id, organizationId),
        with: {
            owner: true,
        },
    });
    return organizationResult;
};
export const isAdminPresent = async () => {
    const admin = await db.query.member.findFirst({
        where: eq(member.role, "owner"),
    });
    if (!admin) {
        return false;
    }
    return true;
};
export const findOwner = async () => {
    const admin = await db.query.member.findFirst({
        where: eq(member.role, "owner"),
        with: {
            user: true,
        },
    });
    if (!admin) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Admin not found",
        });
    }
    return admin;
};
export const getUserByToken = async (token) => {
    const userResult = await db.query.invitation.findFirst({
        where: eq(invitation.id, token),
        columns: {
            id: true,
            email: true,
            status: true,
            expiresAt: true,
            role: true,
            inviterId: true,
        },
    });
    if (!userResult) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Invitation not found",
        });
    }
    const userAlreadyExists = await db.query.user.findFirst({
        where: eq(user.email, userResult?.email || ""),
    });
    const { expiresAt, ...rest } = userResult;
    return {
        ...rest,
        isExpired: userResult.expiresAt < new Date(),
        userAlreadyExists: !!userAlreadyExists,
    };
};
export const removeUserById = async (userId) => {
    await db
        .delete(user)
        .where(eq(user.id, userId))
        .returning()
        .then((res) => res[0]);
};
export const getAetherMailerUrl = async () => {
    if (IS_CLOUD) {
        return "https://app.aether-mailer.com";
    }
    const settings = await getWebServerSettings();
    if (settings?.host) {
        const protocol = settings?.https ? "https" : "http";
        return `${protocol}://${settings?.host}`;
    }
    // Dashboard/frontend is served on port 3000 by default; do not depend on the API process PORT.
    const port = process.env.AETHER_MAILER_DASHBOARD_PORT || "3000";
    return `http://${settings?.serverIp}:${port}`;
};
const TRUSTED_ORIGINS_CACHE_TTL_MS = 30 * 60_000;
let trustedOriginsCache = null;
export const invalidateTrustedOriginsCache = () => {
    trustedOriginsCache = null;
};
export const getTrustedOrigins = async () => {
    const runQuery = async () => {
        const rows = await db
            .select({ trustedOrigins: user.trustedOrigins })
            .from(member)
            .innerJoin(user, eq(member.userId, user.id))
            .where(eq(member.role, "owner"));
        return Array.from(new Set(rows.flatMap((r) => r.trustedOrigins ?? [])));
    };
    if (IS_CLOUD) {
        const now = Date.now();
        if (trustedOriginsCache && now < trustedOriginsCache.expiresAt) {
            return trustedOriginsCache.data;
        }
        try {
            const trustedOrigins = await runQuery();
            trustedOriginsCache = {
                data: trustedOrigins,
                expiresAt: now + TRUSTED_ORIGINS_CACHE_TTL_MS,
            };
            return trustedOrigins;
        }
        catch (error) {
            console.error("Failed to fetch trusted origins:", error);
            return trustedOriginsCache?.data ?? [];
        }
    }
    try {
        return await runQuery();
    }
    catch (error) {
        console.error("Failed to fetch trusted origins:", error);
        return [];
    }
};
export const getTrustedProviders = async () => {
    try {
        const providers = await db.query.ssoProvider.findMany();
        return providers.map((provider) => provider.providerId);
    }
    catch (error) {
        return [];
    }
};
