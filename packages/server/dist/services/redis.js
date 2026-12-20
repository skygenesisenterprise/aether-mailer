import { db } from "../db/index.js";
import { buildAppName, redis, } from "../db/schema/index.js";
import { generatePassword } from "../templates/index.js";
import { buildRedis } from "../utils/databases/redis.js";
import { pullImage, waitForSwarmServiceConvergence, } from "../utils/docker/utils.js";
import { execAsyncRemote } from "../utils/process/execAsync.js";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { quote } from "shell-quote";
import { validUniqueServerAppName } from "./project.js";
import { assertServiceQuotaChange, hasResourceLimitChange, } from "./project-quota.js";
// https://github.com/drizzle-team/drizzle-orm/discussions/1483#discussioncomment-7523881
export const createRedis = async (input) => {
    const appName = buildAppName("redis", input.appName);
    const valid = await validUniqueServerAppName(appName);
    if (!valid) {
        throw new TRPCError({
            code: "CONFLICT",
            message: "Service with this 'AppName' already exists",
        });
    }
    const newRedis = await db
        .insert(redis)
        .values({
        ...input,
        databasePassword: input.databasePassword
            ? input.databasePassword
            : generatePassword(),
        appName,
    })
        .returning()
        .then((value) => value[0]);
    if (!newRedis) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error input: Inserting redis database",
        });
    }
    return newRedis;
};
export const findRedisById = async (redisId) => {
    const result = await db.query.redis.findFirst({
        where: eq(redis.redisId, redisId),
        with: {
            environment: {
                with: {
                    project: true,
                },
            },
            mounts: true,
            server: true,
        },
    });
    if (!result) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Redis not found",
        });
    }
    return result;
};
export const updateRedisById = async (redisId, redisData) => {
    const { appName, ...rest } = redisData;
    if (hasResourceLimitChange(rest)) {
        const current = await findRedisById(redisId);
        await assertServiceQuotaChange({
            projectId: current.environment.project.projectId,
            serviceType: "redis",
            serviceId: redisId,
            current,
            changes: rest,
        });
    }
    const result = await db
        .update(redis)
        .set({
        ...rest,
    })
        .where(eq(redis.redisId, redisId))
        .returning();
    return result[0];
};
export const removeRedisById = async (redisId) => {
    const result = await db
        .delete(redis)
        .where(eq(redis.redisId, redisId))
        .returning();
    return result[0];
};
export const deployRedis = async (redisId, onData) => {
    const redis = await findRedisById(redisId);
    try {
        await updateRedisById(redisId, {
            applicationStatus: "running",
        });
        onData?.("Starting redis deployment...");
        if (redis.serverId) {
            await execAsyncRemote(redis.serverId, `docker pull ${quote([redis.dockerImage])}`, onData);
        }
        else {
            await pullImage(redis.dockerImage, onData);
        }
        await buildRedis(redis);
        await waitForSwarmServiceConvergence(redis.appName, redis.serverId);
        await updateRedisById(redisId, {
            applicationStatus: "done",
        });
        onData?.("Deployment completed successfully!");
    }
    catch (error) {
        onData?.(`Error: ${error}`);
        await updateRedisById(redisId, {
            applicationStatus: "error",
        });
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Error on deploy redis${error}`,
        });
    }
    return redis;
};
