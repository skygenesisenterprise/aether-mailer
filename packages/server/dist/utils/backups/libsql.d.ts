import type { BackupSchedule } from "../../services/backup.js";
import type { Libsql } from "../../services/libsql.js";
export declare const runLibsqlBackup: (libsql: Libsql, backup: BackupSchedule) => Promise<void>;
