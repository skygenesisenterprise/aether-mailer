export declare const GRAFANA_TIMEOUT_MS = 15000;
export interface GrafanaClientOptions {
    baseUrl: string;
    /** Grafana service-account token (`glsa_…`). Never a personal password. */
    token?: string;
    timeoutMs?: number;
    allowPrivateNetworks?: boolean;
}
export interface GrafanaDatasourceView {
    uid: string;
    name: string;
    type: string;
    url: string;
    isDefault: boolean;
}
export interface GrafanaDashboardRef {
    uid: string;
    title: string;
    url: string;
    folderTitle?: string;
}
/**
 * Minimal Grafana HTTP adapter (visualization only).
 *
 * Nothing here is required for Prometheus reads. Importing this module must
 * never pull a Grafana dependency into Prometheus-only code paths.
 */
export declare const createGrafanaClient: (options: GrafanaClientOptions) => {
    baseUrl: string;
    health: () => Promise<boolean>;
    listDatasources: () => Promise<GrafanaDatasourceView[]>;
    listDashboards: (query?: string) => Promise<GrafanaDashboardRef[]>;
    /**
     * Opt-in, non-destructive dashboard import.
     *
     * Defaults to `overwrite: false` so existing dashboards and user
     * customizations are never clobbered silently; callers must pass
     * `overwrite: true` explicitly after user confirmation.
     */
    importDashboard: (dashboard: Record<string, unknown>, { overwrite }?: {
        overwrite?: boolean;
    }) => Promise<{
        uid: string;
        url: string;
    }>;
    /** Deep link to Grafana Explore for a PromQL expression. */
    exploreUrl: (expr: string) => string;
};
export type GrafanaClient = ReturnType<typeof createGrafanaClient>;
