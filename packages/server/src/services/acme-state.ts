import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { decryptValue, encryptValue } from "../lib/encryption";

// Independent commits are intentional: each checkpoint must survive a process
// crash. Long external ACME operations never hold a global database lock.
export async function checkpoint<T>(id:string):Promise<T|undefined> {
	const [row]=await db.execute(sql`select payload from native_acme where id=${id}`);
	return row ? JSON.parse(decryptValue(String(row.payload))) : undefined;
}
export async function saveCheckpoint(id:string,value?:unknown) {
	if(value===undefined) {
		await db.execute(sql`delete from native_acme where id=${id}`);
		return;
	}
	const payload=encryptValue(JSON.stringify(value));
	await db.execute(sql`insert into native_acme (id,payload) values (${id},${payload})
		on conflict (id) do update set payload=excluded.payload`);
}

/** List durable checkpoint ids by prefix (used to clean up isolated receipts). */
export async function listCheckpointIds(prefix:string):Promise<string[]> {
	const rows=await db.execute(sql`select id from native_acme where id like ${`${prefix}%`}`);
	return rows.map(row=>String(row.id));
}

export interface AcmeLease {
	id: string;
	ownerToken: string;
	expiresAt: number;
}

/**
 * Lease payloads are plain JSON terminated by an expiry timestamp. The old
 * format stored only a numeric expiry; those records are still recognised and
 * can be taken over after expiry. Lease rows are never read by `checkpoint()`.
 */
const parseLease = (value: unknown): { ownerToken: string; expiresAt: number } | null => {
	const raw = String(value ?? "");
	if (/^\d+$/.test(raw)) {
		return { ownerToken: "legacy", expiresAt: Number(raw) };
	}
	try {
		const parsed = JSON.parse(raw) as { ownerToken?: unknown; expiresAt?: unknown };
		if (
			typeof parsed.ownerToken === "string" &&
			typeof parsed.expiresAt === "number" &&
			Number.isFinite(parsed.expiresAt)
		) {
			return { ownerToken: parsed.ownerToken, expiresAt: parsed.expiresAt };
		}
	} catch {
		// Unknown payloads are treated as expired and may be replaced.
	}
	return null;
};

export async function acquireLease(
	id: string,
	ttlMs: number,
	now = Date.now(),
	ownerToken = randomUUID(),
): Promise<AcmeLease | null> {
	const leaseId = `lease:${id}`;
	const expiresAt = now + ttlMs;
	const payload = JSON.stringify({ ownerToken, expiresAt });
	const rows = await db.execute(sql`insert into native_acme (id,payload) values (${leaseId},${payload})
		on conflict (id) do update set payload=excluded.payload
		where case
			when payload ~ '^[0-9]+$' then payload::bigint < ${now}
			when left(payload,1) = '{' then coalesce(nullif(payload::jsonb->>'expiresAt','')::bigint,0) < ${now}
			else true
		end
		returning id`);
	if (rows.length === 0) return null;
	return { id, ownerToken, expiresAt };
}

export async function renewLease(
	id: string,
	ownerToken: string,
	ttlMs: number,
	now = Date.now(),
): Promise<boolean> {
	const leaseId = `lease:${id}`;
	const expiresAt = now + ttlMs;
	const payload = JSON.stringify({ ownerToken, expiresAt });
	const rows = await db.execute(sql`update native_acme
		set payload=${payload}
		where id=${leaseId}
			and left(payload,1) = '{'
			and payload::jsonb->>'ownerToken' = ${ownerToken}
			and coalesce(nullif(payload::jsonb->>'expiresAt','')::bigint,0) > ${now}
		returning id`);
	return rows.length > 0;
}

export async function assertLeaseOwnership(
	id: string,
	ownerToken: string,
	now = Date.now(),
): Promise<boolean> {
	const leaseId = `lease:${id}`;
	const rows = await db.execute(sql`select payload from native_acme where id=${leaseId}`);
	const lease = rows[0] ? parseLease(rows[0].payload) : null;
	return Boolean(lease && lease.ownerToken === ownerToken && lease.expiresAt > now);
}

/** Release only when the caller still owns the lease token. */
export async function releaseLease(
	id: string,
	ownerToken: string,
): Promise<boolean> {
	const leaseId = `lease:${id}`;
	const rows = await db.execute(sql`delete from native_acme
		where id=${leaseId}
			and left(payload,1) = '{'
			and payload::jsonb->>'ownerToken' = ${ownerToken}
		returning id`);
	return rows.length > 0;
}
