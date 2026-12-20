import { and, eq } from "drizzle-orm";
import { type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { dbUrl } from "./constants.js";
import * as schema from "./schema/index.js";
export { and, eq };
export * from "./schema/index.js";
type Database = PostgresJsDatabase<typeof schema>;
export declare const db: Database;
export { dbUrl };
