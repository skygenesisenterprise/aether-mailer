import { type RouteTls, type TlsPlan } from "../utils/tls/strategy.js";
interface Target {
    applicationId?: string | null;
    previewDeploymentId?: string | null;
    composeId?: string | null;
}
export declare function domainTarget(route: Target): Promise<{
    organizationId: string;
    serverId: string | null;
}>;
export declare function effectiveEmail(serverId: string | null, provided?: string | null): Promise<string>;
export declare function traefikOwns(serverId: string | null, host: string): Promise<boolean>;
export declare function planTls(route: RouteTls & {
    customEntrypoint?: string | null;
}, target: Pick<TlsPlan, "serverId" | "organizationId">, email?: string | null): Promise<TlsPlan | null>;
export declare function planDomain(route: RouteTls & Target & {
    customEntrypoint?: string | null;
}): Promise<TlsPlan | null>;
/**
 * Re-evaluate existing routes. Routes without a TLS plan (or with stale,
 * invalid plans) are migrated to the adaptive model safely. Valid existing
 * certificates are reused through `planTls`; no user recreation is required.
 * Compose routes only persist the plan (`redeployRequired`) and never restart
 * production applications silently. File-provider routes are regenerated and
 * applied before the new plan is persisted.
 */
export declare function reconcileTlsPlans(options?: {
    persist?: boolean;
}): Promise<TlsPlan[]>;
export declare function nativeRoutes(): Promise<TlsPlan[]>;
export {};
