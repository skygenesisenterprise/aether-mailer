import { type apiTransferService } from "../db/schema/index.js";
import type { z } from "zod";
export type TransferServiceInput = z.infer<typeof apiTransferService> & {
    organizationId: string;
};
type Logger = (line: string) => void;
export declare const volumeExportCommand: (volume: string) => string;
export declare const volumeImportCommand: (volume: string) => string;
export declare const directoryExportCommand: (directory: string) => string;
export declare const directoryImportCommand: (directory: string) => string;
export declare const transferService: (input: TransferServiceInput, log: Logger) => Promise<{
    serviceType: "application" | "compose" | "game-server" | "libsql" | "mariadb" | "mongo" | "mysql" | "postgres" | "redis";
    serviceId: string;
    appName: string;
    targetServerId: string | null;
    targetName: string;
}>;
export {};
