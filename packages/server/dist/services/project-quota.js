import { db } from "../db/index.js";
import { projects } from "../db/schema/index.js";
import { TRPCError } from "@trpc/server";
import { eq, sql } from "drizzle-orm";
/**
 * Project resource quotas.
 *
 * Quotas are a **logical Aether Mailer guardrail**: they cap the per-service Docker
 * limits that services *declare* inside a project. They do not create an
 * additional runtime isolation layer — Docker/Swarm still enforce each
 * service's own `cpuLimit`/`memoryLimit`. Services with no declared limit
 * count as `0`, so the quota only bounds configured limits; the API and UI
 * label it accordingly.
 *
 * Units mirror the service columns: CPU in nanocpus (1 CPU = 1e9) and memory
 * in bytes.
 */
export const QUOTA_METERS = [
    "cpuLimit",
    "cpuReservation",
    "memoryLimit",
    "memoryReservation",
];
export const RESOURCE_SERVICE_TYPES = [
    "application",
    "game-server",
    "libsql",
    "mariadb",
    "mongo",
    "mysql",
    "postgres",
    "redis",
];
export const RESOURCE_SERVICE_TABLES = [
    { type: "application", table: "application", idColumn: "applicationId" },
    {
        type: "game-server",
        table: "game_server",
        idColumn: "gameServerId",
    },
    { type: "libsql", table: "libsql", idColumn: "libsqlId" },
    { type: "mariadb", table: "mariadb", idColumn: "mariadbId" },
    { type: "mongo", table: "mongo", idColumn: "mongoId" },
    { type: "mysql", table: "mysql", idColumn: "mysqlId" },
    { type: "postgres", table: "postgres", idColumn: "postgresId" },
    { type: "redis", table: "redis", idColumn: "redisId" },
];
const METER_LABELS = {
    cpuLimit: "CPU limit",
    cpuReservation: "CPU reservation",
    memoryLimit: "memory limit",
    memoryReservation: "memory reservation",
};
const EMPTY_USAGE = () => ({
    cpuLimit: 0,
    cpuReservation: 0,
    memoryLimit: 0,
    memoryReservation: 0,
});
/**
 * Parses a service/quota value. Invalid, empty, zero and negative values all
 * mean "no limit configured" for quota accounting.
 */
export const parseQuotaValue = (value) => {
    if (value === null || value === undefined || value === "") {
        return 0;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
};
const formatBytes = (value) => {
    if (value >= 1024 ** 3) {
        return `${Number((value / 1024 ** 3).toFixed(2))} GiB`;
    }
    if (value >= 1024 ** 2) {
        return `${Number((value / 1024 ** 2).toFixed(2))} MiB`;
    }
    return `${value} B`;
};
export const formatQuotaValue = (meter, value) => meter === "cpuLimit" || meter === "cpuReservation"
    ? `${Number((value / 1_000_000_000).toFixed(2))} CPU`
    : formatBytes(value);
const normalizeLimits = (limits) => {
    const usage = EMPTY_USAGE();
    if (!limits) {
        return usage;
    }
    for (const meter of QUOTA_METERS) {
        usage[meter] = parseQuotaValue(limits[meter]);
    }
    return usage;
};
/**
 * Compares the projected usage against every configured quota and returns
 * each exceeded meter. An unset (`null`) quota never constrains.
 */
export const findQuotaViolations = ({ quota, usage, requested, }) => {
    const requestedUsage = normalizeLimits(requested);
    const violations = [];
    for (const meter of QUOTA_METERS) {
        const limit = quota[meter];
        if (limit === null || limit === undefined) {
            continue;
        }
        const used = usage[meter];
        const asked = requestedUsage[meter];
        const total = used + asked;
        if (total > parseQuotaValue(limit)) {
            violations.push({
                meter,
                quota: parseQuotaValue(limit),
                used,
                requested: asked,
                total,
            });
        }
    }
    return violations;
};
/**
 * Refusal raised when a change would exceed a project quota. It is a
 * `TRPCError` with `PRECONDITION_FAILED` so routers can surface an explicit
 * message, and it carries structured audit metadata.
 */
export class ProjectQuotaExceededError extends TRPCError {
    projectId;
    violations;
    serviceType;
    serviceId;
    operation;
    constructor({ projectId, violations, serviceType, serviceId, operation = "service", }) {
        const details = operation === "project"
            ? violations
                .map((violation) => `${METER_LABELS[violation.meter]} would be set to ${formatQuotaValue(violation.meter, violation.quota)}, but services in the project already declare ${formatQuotaValue(violation.meter, violation.used)}`)
                .join("; ")
            : violations
                .map((violation) => `${METER_LABELS[violation.meter]} is ${formatQuotaValue(violation.meter, violation.quota)}, but this change would reach ${formatQuotaValue(violation.meter, violation.total)} (${formatQuotaValue(violation.meter, violation.used)} already used in the project)`)
                .join("; ");
        super({
            code: "PRECONDITION_FAILED",
            message: operation === "project"
                ? `Project quota cannot be lowered: ${details}. Lower the service limits first; no resource was changed.`
                : `Project quota exceeded: ${details}. The change was refused; lower the service limits or raise the project quota first.`,
        });
        this.name = "ProjectQuotaExceededError";
        this.projectId = projectId;
        this.violations = violations;
        this.serviceType = serviceType;
        this.serviceId = serviceId;
        this.operation = operation;
    }
    get auditMetadata() {
        return {
            operation: this.operation,
            projectId: this.projectId,
            serviceType: this.serviceType,
            serviceId: this.serviceId,
            violations: this.violations,
        };
    }
}
/**
 * Sums the declared limits of every service in the project. `exclude` removes
 * the service being edited so its new values can be evaluated in isolation.
 * Compose stacks have no per-service limit columns and therefore contribute
 * nothing; the operator documentation states this explicitly.
 */
export const getProjectQuotaUsage = async (projectId, exclude) => {
    const selectMeter = (meter) => sql `coalesce(sum(case when s.${sql.raw(`"${meter}"`)} ~ '^[0-9]+$' then s.${sql.raw(`"${meter}"`)}::bigint else 0 end), 0)`;
    const branches = RESOURCE_SERVICE_TABLES.map(({ type, table, idColumn }) => {
        const exclusion = exclude?.type === type
            ? sql `and s.${sql.raw(`"${idColumn}"`)} <> ${exclude.id}`
            : sql ``;
        return sql `
			select
				${selectMeter("cpuLimit")} as "cpuLimit",
				${selectMeter("cpuReservation")} as "cpuReservation",
				${selectMeter("memoryLimit")} as "memoryLimit",
				${selectMeter("memoryReservation")} as "memoryReservation"
			from ${sql.raw(`"${table}"`)} s
			join "environment" e on e."environmentId" = s."environmentId"
			where e."projectId" = ${projectId} ${exclusion}
		`;
    });
    const rows = (await db.execute(sql `
		select
			coalesce(sum(limits."cpuLimit"), 0) as "cpuLimit",
			coalesce(sum(limits."cpuReservation"), 0) as "cpuReservation",
			coalesce(sum(limits."memoryLimit"), 0) as "memoryLimit",
			coalesce(sum(limits."memoryReservation"), 0) as "memoryReservation"
		from (${sql.join(branches, sql ` union all `)}) limits
	`));
    const row = rows[0];
    return {
        cpuLimit: parseQuotaValue(row?.cpuLimit),
        cpuReservation: parseQuotaValue(row?.cpuReservation),
        memoryLimit: parseQuotaValue(row?.memoryLimit),
        memoryReservation: parseQuotaValue(row?.memoryReservation),
    };
};
export const findProjectQuota = async (projectId) => {
    const project = await db.query.projects.findFirst({
        columns: {
            projectId: true,
            cpuLimit: true,
            cpuReservation: true,
            memoryLimit: true,
            memoryReservation: true,
        },
        where: eq(projects.projectId, projectId),
    });
    return {
        cpuLimit: project?.cpuLimit ?? null,
        cpuReservation: project?.cpuReservation ?? null,
        memoryLimit: project?.memoryLimit ?? null,
        memoryReservation: project?.memoryReservation ?? null,
    };
};
const assertNoViolations = ({ projectId, violations, serviceType, serviceId, }) => {
    if (violations.length > 0) {
        throw new ProjectQuotaExceededError({
            projectId,
            violations,
            serviceType,
            serviceId,
        });
    }
};
export const hasResourceLimitChange = (changes) => QUOTA_METERS.some((meter) => changes[meter] !== undefined);
/**
 * Validates a partial update by merging it over the service's current limits,
 * so a change to one meter is still checked against all configured quotas.
 */
export const assertServiceQuotaChange = async ({ projectId, serviceType, serviceId, current, changes, }) => {
    if (!hasResourceLimitChange(changes)) {
        return;
    }
    const effective = {};
    for (const meter of QUOTA_METERS) {
        effective[meter] =
            changes[meter] !== undefined ? changes[meter] : current[meter];
    }
    await assertProjectQuotaForService({
        projectId,
        serviceType,
        serviceId,
        limits: effective,
    });
};
/**
 * Validates the full effective limits of one service against its project
 * quota, excluding the service's previous values from usage.
 */
export const assertProjectQuotaForService = async ({ projectId, serviceType, serviceId, limits, }) => {
    const quota = await findProjectQuota(projectId);
    if (QUOTA_METERS.every((meter) => quota[meter] === null)) {
        return;
    }
    const usage = await getProjectQuotaUsage(projectId, {
        type: serviceType,
        id: serviceId,
    });
    assertNoViolations({
        projectId,
        violations: findQuotaViolations({ quota, usage, requested: limits }),
        serviceType,
        serviceId,
    });
};
/**
 * Validates a new project quota against the project's current usage. This is
 * what refuses lowering a quota below limits that already exist.
 */
export const assertProjectQuotaWithinUsage = async ({ projectId, quota, }) => {
    if (QUOTA_METERS.every((meter) => quota[meter] === null)) {
        return;
    }
    const usage = await getProjectQuotaUsage(projectId);
    const violations = findQuotaViolations({ quota, usage });
    if (violations.length > 0) {
        throw new ProjectQuotaExceededError({
            projectId,
            violations,
            operation: "project",
        });
    }
};
