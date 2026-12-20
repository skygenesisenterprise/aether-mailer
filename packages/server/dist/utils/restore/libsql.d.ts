import type { apiRestoreBackup } from "../../db/schema/index.js";
import type { Destination } from "../../services/destination.js";
import type { Libsql } from "../../services/libsql.js";
import type { z } from "zod";
export declare const restoreLibsqlBackup: (libsql: Libsql, destination: Destination, backupInput: z.infer<typeof apiRestoreBackup>, emit: (log: string) => void) => Promise<void>;
