import { TRPCError } from "@trpc/server";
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
export declare const QUOTA_METERS: readonly ["cpuLimit", "cpuReservation", "memoryLimit", "memoryReservation"];
export type QuotaMeter = (typeof QUOTA_METERS)[number];
export declare const RESOURCE_SERVICE_TYPES: readonly ["application", "game-server", "libsql", "mariadb", "mongo", "mysql", "postgres", "redis"];
export type ResourceServiceType = (typeof RESOURCE_SERVICE_TYPES)[number];
export type ResourceLimits = Partial<Record<QuotaMeter, string | null>>;
export type ProjectQuota = Record<QuotaMeter, string | null>;
export type ProjectQuotaUsage = Record<QuotaMeter, number>;
export interface QuotaViolation {
    meter: QuotaMeter;
    /** Project quota, in the meter's native unit. */
    quota: number;
    /** Usage of every other service in the project. */
    used: number;
    /** Usage requested by the change being applied. */
    requested: number;
    /** `used + requested`, the value that would exist after the change. */
    total: number;
}
export declare const RESOURCE_SERVICE_TABLES: Array<{
    type: ResourceServiceType;
    table: string;
    idColumn: string;
}>;
/**
 * Parses a service/quota value. Invalid, empty, zero and negative values all
 * mean "no limit configured" for quota accounting.
 */
export declare const parseQuotaValue: (value: string | number | null | undefined) => number;
export declare const formatQuotaValue: (meter: QuotaMeter, value: number) => string;
/**
 * Compares the projected usage against every configured quota and returns
 * each exceeded meter. An unset (`null`) quota never constrains.
 */
export declare const findQuotaViolations: ({ quota, usage, requested, }: {
    quota: ProjectQuota;
    usage: ProjectQuotaUsage;
    requested?: ResourceLimits;
}) => QuotaViolation[];
/**
 * Refusal raised when a change would exceed a project quota. It is a
 * `TRPCError` with `PRECONDITION_FAILED` so routers can surface an explicit
 * message, and it carries structured audit metadata.
 */
export declare class ProjectQuotaExceededError extends TRPCError {
    readonly projectId: string;
    readonly violations: QuotaViolation[];
    readonly serviceType?: ResourceServiceType;
    readonly serviceId?: string;
    readonly operation: "service" | "project";
    constructor({ projectId, violations, serviceType, serviceId, operation, }: {
        projectId: string;
        violations: QuotaViolation[];
        serviceType?: ResourceServiceType;
        serviceId?: string;
        operation?: "service" | "project";
    });
    get auditMetadata(): {
        operation: "project" | "service";
        projectId: string;
        serviceType: "application" | "game-server" | "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis" | undefined;
        serviceId: string | undefined;
        violations: QuotaViolation[];
    };
}
/**
 * Sums the declared limits of every service in the project. `exclude` removes
 * the service being edited so its new values can be evaluated in isolation.
 * Compose stacks have no per-service limit columns and therefore contribute
 * nothing; the operator documentation states this explicitly.
 */
export declare const getProjectQuotaUsage: (projectId: string, exclude?: {
    type: ResourceServiceType;
    id: string;
}) => Promise<ProjectQuotaUsage>;
export declare const findProjectQuota: (projectId: string) => Promise<ProjectQuota>;
export declare const hasResourceLimitChange: (changes: ResourceLimits) => boolean;
/**
 * Validates a partial update by merging it over the service's current limits,
 * so a change to one meter is still checked against all configured quotas.
 */
export declare const assertServiceQuotaChange: ({ projectId, serviceType, serviceId, current, changes, }: {
    projectId: string;
    serviceType: ResourceServiceType;
    serviceId: string;
    current: ResourceLimits;
    changes: ResourceLimits;
}) => Promise<void>;
/**
 * Validates the full effective limits of one service against its project
 * quota, excluding the service's previous values from usage.
 */
export declare const assertProjectQuotaForService: ({ projectId, serviceType, serviceId, limits, }: {
    projectId: string;
    serviceType: ResourceServiceType;
    serviceId: string;
    limits: ResourceLimits;
}) => Promise<void>;
/**
 * Validates a new project quota against the project's current usage. This is
 * what refuses lowering a quota below limits that already exist.
 */
export declare const assertProjectQuotaWithinUsage: ({ projectId, quota, }: {
    projectId: string;
    quota: ProjectQuota;
}) => Promise<void>;
