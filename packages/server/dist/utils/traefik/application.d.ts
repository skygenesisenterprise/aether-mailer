import type { Domain } from "../../services/domain.js";
import type { FileConfig, HttpLoadBalancerService } from "./file-types.js";
export declare const createTraefikConfig: (appName: string) => void;
export declare const removeTraefikConfig: (appName: string, serverId?: string | null) => Promise<void>;
export declare const removeTraefikConfigRemote: (appName: string, serverId: string) => Promise<void>;
export declare const loadOrCreateConfig: (appName: string) => FileConfig;
export declare const loadOrCreateConfigRemote: (serverId: string, appName: string) => Promise<FileConfig>;
export declare const readConfig: (appName: string) => string | null;
export declare const readRemoteConfig: (serverId: string, appName: string) => Promise<string | null>;
export declare const readMonitoringConfig: (readAll?: boolean) => Promise<string | null>;
export declare const readConfigInPath: (pathFile: string, serverId?: string) => Promise<string | null>;
export declare const atomicWriteLocal: (configPath: string, content: string) => void;
export declare const writeConfig: (appName: string, traefikConfig: string) => Promise<void>;
export declare const writeConfigRemote: (serverId: string, appName: string, traefikConfig: string) => Promise<void>;
export declare const resolveTraefikConfigPath: (pathFile: string, isServer?: boolean, mode?: "read" | "write", serverId?: string) => Promise<string>;
export declare const writeTraefikConfigInPath: (pathFile: string, traefikConfig: string, serverId?: string) => Promise<void>;
/**
 * A dynamic configuration is empty only when it contains no supported resource
 * at all. Middleware-only, TLS-only, TCP-only and UDP-only files are valid and
 * must never be deleted as if they were empty routers/services.
 */
export declare const hasMeaningfulTraefikResources: (traefikConfig: FileConfig) => boolean;
export interface TraefikRuntimeCheck {
    status: "configuration-operational" | "runtime-verification-unavailable";
    runtimeAvailable: boolean;
    runtimeVerified: boolean;
    fileApplied: boolean;
    issues: string[];
}
export interface TraefikApplyVerification extends TraefikRuntimeCheck {
    appName: string;
    checkedAt: string;
}
export interface TraefikApplyOptions {
    serverId?: string | null;
    requireRuntime?: boolean;
    /** Runtime acceptance check. A rejection restores the previous configuration. */
    verify?: () => Promise<unknown>;
    /** Expected previous content hash to reject stale concurrent writes. */
    baseContentHash?: string;
}
export interface TraefikApplyResult {
    applied: boolean;
    verification: TraefikApplyVerification | null;
    lastKnownGoodUpdated: boolean;
}
export declare const applyTraefikConfig: (traefikConfig: FileConfig, appName: string, options?: TraefikApplyOptions) => Promise<TraefikApplyResult>;
/** Confirm a config file was actually removed during reconciliation. */
export declare const verifyTraefikConfigRemoved: (appName: string, serverId?: string | null) => Promise<TraefikApplyVerification>;
/** Pure structural/runtime comparator used by the runtime verifier and tests. */
export declare function checkTraefikRuntimeState(params: {
    expected: FileConfig;
    previous?: FileConfig;
    routers: Array<{
        name: string;
        rule?: string | null;
        certResolver?: string | null;
        status?: string;
        service?: string | null;
        entryPoints?: string[];
        middlewares?: string[];
        tls?: unknown;
        error?: string | null;
    }>;
    services: Array<{
        name: string;
        status?: string;
    }>;
    middlewares?: Array<{
        name: string;
        status?: string;
    }>;
    entryPoints?: string[];
}): string[];
export declare const convergenceMs: (value?: string | undefined) => number;
/**
 * Verify the applied file, then observe the real Traefik runtime when its API
 * is reachable. A written file is never reported as runtime-verified. When the
 * API is unreachable the result explicitly says runtime-verification-unavailable.
 */
export declare const verifyAppliedTraefikConfig: (appName: string, expected: FileConfig, serverId?: string | null, options?: {
    previous?: FileConfig;
    convergenceMs?: number;
}) => Promise<TraefikApplyVerification>;
/** Remove abandoned candidate snapshots that are not part of active configs. */
export declare const cleanupCandidateConfigs: (appName: string, serverId?: string | null) => Promise<void>;
/**
 * Public app-config writer. All callers get validate → atomic apply → read-back
 * → rollback, so a silently ignored dynamic file never becomes "active".
 */
export declare const writeAppTraefikConfig: (traefikConfig: FileConfig, appName: string, serverId?: string | null) => Promise<void>;
/** Validated, observed writers for named non-app dynamic config files. */
export declare const writeTraefikConfig: (traefikConfig: FileConfig, appName: string) => Promise<void>;
export declare const writeTraefikConfigRemote: (traefikConfig: FileConfig, appName: string, serverId: string) => Promise<void>;
export declare const restoreLastGoodTraefikConfig: (appName: string, serverId?: string | null) => Promise<void>;
export declare const createServiceConfig: (appName: string, domain: Domain) => {
    loadBalancer: HttpLoadBalancerService;
};
