import type { CapabilityMatrix } from "./types.js";
import type { CompatibilityReport, MigrationInventory, MigrationPlan } from "./types.js";
export declare function buildCompatibilityReport(inventory: MigrationInventory, destination: CapabilityMatrix): CompatibilityReport;
export declare function buildMigrationPlan(inventory: MigrationInventory, compatibility: CompatibilityReport): MigrationPlan;
