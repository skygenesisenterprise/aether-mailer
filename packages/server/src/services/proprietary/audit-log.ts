import { db } from "@aether-mailer/server/db";
import type {
	AuditAction,
	AuditResourceType,
} from "@aether-mailer/server/db/schema";
import { auditLog } from "@aether-mailer/server/db/schema";
import { and, asc, desc, eq, gte, ilike, lte, or } from "drizzle-orm";

export type { AuditAction, AuditResourceType };

type Database = typeof db;
/** A database handle or an open transaction: audit writes work in both. */
export type AuditExecutor =
	| Database
	| Parameters<Parameters<Database["transaction"]>[0]>[0];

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
 * Inserts an audit entry through `executor`, throwing on failure.
 *
 * Pass the transaction that performs the business write to commit the event
 * atomically with it: the workspace and its audit row then exist together or
 * not at all. The audit sink is the same PostgreSQL database, so there is no
 * delivery to retry and no outbox to drain.
 */
export const insertAuditLog = async (
	input: CreateAuditLogInput,
	executor: AuditExecutor = db,
) => {
	await executor.insert(auditLog).values({
		organizationId: input.organizationId,
		userId: input.userId,
		userEmail: input.userEmail,
		userRole: input.userRole,
		action: input.action,
		resourceType: input.resourceType,
		resourceId: input.resourceId,
		resourceName: input.resourceName,
		metadata: input.metadata ? JSON.stringify(input.metadata) : undefined,
	});
};

/**
 * Creates an audit log entry outside a business transaction. Fire-and-forget
 * safe — errors are swallowed so a logging failure never breaks the main
 * operation. Workspace creation uses `insertAuditLog` inside its transaction
 * instead, where losing the event is not acceptable.
 */
export const createAuditLog = async (input: CreateAuditLogInput) => {
	try {
		await insertAuditLog(input);
	} catch (err) {
		console.error("[audit-log] Failed to create audit log entry:", err);
	}
};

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

export const getAuditLogs = async (input: GetAuditLogsInput) => {
	const {
		organizationId,
		userId,
		userEmail,
		search,
		resourceName,
		action,
		resourceType,
		from,
		to,
		sortOrder = "desc",
		limit = 50,
		offset = 0,
	} = input;

	const conditions = [eq(auditLog.organizationId, organizationId)];

	if (userId) conditions.push(eq(auditLog.userId, userId));
	if (userEmail) conditions.push(ilike(auditLog.userEmail, `%${userEmail}%`));
	if (search?.trim()) {
		const term = `%${search.trim()}%`;
		const searchCondition = or(
			ilike(auditLog.userEmail, term),
			ilike(auditLog.action, term),
			ilike(auditLog.resourceType, term),
			ilike(auditLog.resourceId, term),
			ilike(auditLog.resourceName, term),
		);
		if (searchCondition) conditions.push(searchCondition);
	}
	if (resourceName)
		conditions.push(ilike(auditLog.resourceName, `%${resourceName}%`));
	if (action) conditions.push(eq(auditLog.action, action));
	if (resourceType) conditions.push(eq(auditLog.resourceType, resourceType));
	if (from) conditions.push(gte(auditLog.createdAt, from));
	if (to) conditions.push(lte(auditLog.createdAt, to));

	const [logs, total] = await Promise.all([
		db.query.auditLog.findMany({
			where: and(...conditions),
			orderBy:
				sortOrder === "asc"
					? [asc(auditLog.createdAt), asc(auditLog.id)]
					: [desc(auditLog.createdAt), desc(auditLog.id)],
			limit,
			offset,
		}),
		db.$count(auditLog, and(...conditions)),
	]);

	return { logs, total };
};
