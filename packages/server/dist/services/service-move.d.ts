import { type PermissionCtx } from "./permission.js";
import { type QuotaViolation } from "./project-quota.js";
/**
 * Compose has no per-service limit columns, so it participates in the move
 * boundaries (cross-org, target access) but contributes zero to quotas.
 */
export declare const MOVE_SERVICE_TYPES: readonly ["application", "game-server", "libsql", "mariadb", "mongo", "mysql", "postgres", "redis", "compose"];
export type MoveServiceType = (typeof MOVE_SERVICE_TYPES)[number];
export interface ServiceMoveEndpoint {
    projectId: string;
    projectName: string;
    environmentId: string;
    environmentName: string;
}
export interface ServiceMovePreview {
    service: {
        id: string;
        type: MoveServiceType;
        appName: string;
    };
    source: ServiceMoveEndpoint;
    target: ServiceMoveEndpoint;
    sameProject: boolean;
    /**
     * Moving only changes the owning environment/project. No runtime resource
     * is copied or deleted, so these properties travel with the service.
     */
    preserved: {
        identity: true;
        appName: true;
        volumes: true;
        domains: true;
        networks: true;
    };
    permissions: {
        /** Access is recalculated from the target project after the move. */
        recalculatedFromTargetProject: true;
    };
    /** An environment move does not redeploy; the container keeps running. */
    requiresRedeploy: false;
    quota: {
        withinQuota: boolean;
        violations: QuotaViolation[];
    };
}
/**
 * Returns the preview shown before a logical move: source/target, what is
 * preserved without any runtime action, and the target project's quota state.
 * Permission and organization violations are refused immediately.
 */
export declare const previewServiceMove: ({ ctx, serviceType, serviceId, targetEnvironmentId, }: {
    ctx: PermissionCtx;
    serviceType: MoveServiceType;
    serviceId: string;
    targetEnvironmentId: string;
}) => Promise<ServiceMovePreview>;
/**
 * Enforces organization, target-project access and target-project quota before
 * a logical move. Refusals are explicit; nothing is written by this helper.
 */
export declare const assertServiceMoveAllowed: ({ ctx, serviceType, serviceId, targetEnvironmentId, }: {
    ctx: PermissionCtx;
    serviceType: MoveServiceType;
    serviceId: string;
    targetEnvironmentId: string;
}) => Promise<ServiceMovePreview>;
