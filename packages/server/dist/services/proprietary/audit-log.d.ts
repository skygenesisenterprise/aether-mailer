import type { AuditAction, AuditResourceType } from "../../db/schema/index.js";
export type { AuditAction, AuditResourceType };
export interface CreateAuditLogInput {
    organizationId: string;
    userId: string;
    userEmail: string;
    userRole: string;
    action: AuditAction;
    resourceType: AuditResourceType;
    resourceId?: string;
    resourceName?: string;
    metadata?: Record<string, unknown>;
}
/**
 * Creates an audit log entry. Fire-and-forget safe — errors are swallowed
 * so a logging failure never breaks the main operation.
 */
export declare const createAuditLog: (input: CreateAuditLogInput) => Promise<void>;
export interface GetAuditLogsInput {
    organizationId: string;
    userId?: string;
    userEmail?: string;
    search?: string;
    resourceName?: string;
    action?: AuditAction;
    resourceType?: AuditResourceType;
    from?: Date;
    to?: Date;
    sortOrder?: "asc" | "desc";
    limit?: number;
    offset?: number;
}
export declare const getAuditLogs: (input: GetAuditLogsInput) => Promise<{
    logs: {
        action: string;
        createdAt: Date;
        id: string;
        metadata: string | null;
        organizationId: string | null;
        resourceId: string | null;
        resourceName: string | null;
        resourceType: string;
        userEmail: string;
        userId: string | null;
        userRole: string;
    }[];
    total: number;
}>;
