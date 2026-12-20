import type { AuditEvent, CompatibilityReport, DetectedInstallation, MigrationDestinationAdapter, MigrationInventory, MigrationPlan, MigrationRecord, MigrationSourceAdapter, OperationResult } from "./types.js";
export interface EngineEvents {
    audit?: (event: AuditEvent) => void;
}
export declare class MigrationEngine {
    private events?;
    private records;
    constructor(events?: EngineEvents | undefined);
    private emit;
    createRecord(direction: MigrationRecord["direction"]): MigrationRecord;
    getRecord(id: string): MigrationRecord | null;
    private mutate;
    detectInventory(id: string, source: MigrationSourceAdapter): Promise<{
        detected: DetectedInstallation;
        inventory: MigrationInventory;
    }>;
    reportCompatibility(id: string, destination: MigrationDestinationAdapter): CompatibilityReport;
    buildPlan(id: string, destinationOrPlan: MigrationDestinationAdapter | MigrationPlan): Promise<MigrationPlan>;
    confirmPlan(id: string, actor?: string): MigrationRecord;
    confirmStep(id: string, step: "destination-prepared" | "cutover-confirmed" | "completed", actor?: string): MigrationRecord;
    dryRun(id: string): {
        operations: string[];
        manualSteps: string[];
        dataTransfer: string[];
    };
    startExecution(id: string): MigrationRecord;
    applyOperationResult(id: string, operationId: string, status: OperationResult["status"], logLine?: string, error?: unknown): MigrationRecord;
    resume(id: string): {
        pending: string[];
        done: string[];
        failed: string[];
    };
    validateHealth(id: string, checks: Array<{
        name: string;
        ok: boolean;
        detail?: string;
    }>): MigrationRecord;
}
