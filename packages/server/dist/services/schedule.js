import path from "node:path";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { IS_CLOUD, paths } from "../constants/index.js";
import { db } from "../db/index.js";
import { schedules } from "../db/schema/schedule.js";
import { encodeBase64 } from "../utils/docker/utils.js";
import { execAsync, execAsyncRemote } from "../utils/process/execAsync.js";
import { findMemberByUserId } from "./permission.js";
import { findServerById } from "./server.js";
// Host-level schedules (server / aether-mailer-server) run their script as root on the
// host and must stay restricted to owners/admins, regardless of whether the
// request is also tied to a service. Attaching an accessible applicationId must
// not downgrade this to a service-access check.
export const assertHostScheduleAccess = async (ctx, scheduleType, serverId) => {
    if (scheduleType !== "server" && scheduleType !== "aether-mailer-server")
        return;
    if (scheduleType === "aether-mailer-server" && IS_CLOUD) {
        throw new TRPCError({
            code: "FORBIDDEN",
            message: "Host-level schedules are not available in the cloud version.",
        });
    }
    const member = await findMemberByUserId(ctx.user.id, ctx.session.activeOrganizationId);
    if (member.role !== "owner" && member.role !== "admin") {
        throw new TRPCError({
            code: "FORBIDDEN",
            message: "Only owners and admins can manage server-level schedules.",
        });
    }
    if (scheduleType === "server" && serverId) {
        const targetServer = await findServerById(serverId);
        if (targetServer.organizationId !== ctx.session.activeOrganizationId) {
            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: "You don't have access to this server.",
            });
        }
    }
};
export const createSchedule = async (input) => {
    const { scheduleId, ...rest } = input;
    const [newSchedule] = await db
        .insert(schedules)
        .values(rest)
        .returning();
    if (newSchedule &&
        (newSchedule.scheduleType === "aether-mailer-server" ||
            newSchedule.scheduleType === "server")) {
        await handleScript(newSchedule);
    }
    return newSchedule;
};
export const findScheduleById = async (scheduleId) => {
    const schedule = await db.query.schedules.findFirst({
        where: eq(schedules.scheduleId, scheduleId),
        with: {
            application: {
                columns: {
                    applicationId: true,
                    appName: true,
                    serverId: true,
                },
                with: {
                    environment: {
                        with: {
                            project: true,
                        },
                    },
                },
            },
            compose: {
                with: {
                    environment: {
                        with: {
                            project: true,
                        },
                    },
                },
            },
            server: {
                with: {
                    organization: true,
                },
            },
        },
    });
    if (!schedule) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Schedule not found",
        });
    }
    return schedule;
};
export const findScheduleOrganizationId = async (scheduleId) => {
    const schedule = await findScheduleById(scheduleId);
    if (schedule?.application) {
        return schedule?.application?.environment?.project?.organizationId;
    }
    if (schedule?.compose) {
        return schedule?.compose?.environment?.project?.organizationId;
    }
    if (schedule?.server) {
        return schedule?.server?.organization?.id;
    }
    if (schedule?.organizationId) {
        return schedule.organizationId;
    }
    return null;
};
export const deleteSchedule = async (scheduleId) => {
    const schedule = await findScheduleById(scheduleId);
    const serverId = schedule?.serverId ||
        schedule?.application?.serverId ||
        schedule?.compose?.serverId;
    const { SCHEDULES_PATH } = paths(!!serverId);
    const fullPath = path.join(SCHEDULES_PATH, schedule?.appName || "");
    const command = `rm -rf ${fullPath}`;
    if (serverId) {
        await execAsyncRemote(serverId, command);
    }
    else {
        await execAsync(command);
    }
    const scheduleResult = await db
        .delete(schedules)
        .where(eq(schedules.scheduleId, scheduleId));
    if (!scheduleResult) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Schedule not found",
        });
    }
    return true;
};
export const updateSchedule = async (input) => {
    const { scheduleId, ...rest } = input;
    const [updatedSchedule] = await db
        .update(schedules)
        .set(rest)
        .where(eq(schedules.scheduleId, scheduleId))
        .returning();
    if (!updatedSchedule) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Schedule not found",
        });
    }
    if (updatedSchedule?.scheduleType === "aether-mailer-server" ||
        updatedSchedule?.scheduleType === "server") {
        await handleScript(updatedSchedule);
    }
    return updatedSchedule;
};
const handleScript = async (schedule) => {
    const { SCHEDULES_PATH } = paths(!!schedule?.serverId);
    const fullPath = path.join(SCHEDULES_PATH, schedule?.appName || "");
    // Add PID and Schedule ID echo by default to all scripts
    const scriptWithPid = `echo "PID: $$ | Schedule ID: ${schedule.scheduleId}"
${schedule?.script || ""}`;
    const encodedContent = encodeBase64(scriptWithPid);
    const script = `
	 	 mkdir -p ${fullPath}
	 	 rm -f ${fullPath}/script.sh
		 touch ${fullPath}/script.sh
		 chmod +x ${fullPath}/script.sh
		 echo "${encodedContent}" | base64 -d > ${fullPath}/script.sh
	`;
    if (schedule?.scheduleType === "aether-mailer-server") {
        await execAsync(script);
    }
    else if (schedule?.scheduleType === "server") {
        await execAsyncRemote(schedule?.serverId || "", script);
    }
};
