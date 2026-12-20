/**
 * Phase 1 — shared observability contracts for Prometheus/Grafana.
 *
 * These types are intentionally transport-agnostic: the Aether Mailer console must
 * not be coupled to whether metrics come from the managed stack or from an
 * external Prometheus/Grafana pair. Adapters (Phase 3) implement these
 * contracts; the console (Phase 4) only consumes them.
 *
 * Design rules enforced here:
 * - Absent data is explicit (`data: null` + typed error), never `0`/healthy.
 * - Secrets never appear in labels, queries, logs, or API views.
 * - Prometheus read paths must not depend on Grafana at runtime.
 */
const OBSERVABILITY_LABEL_KEYS = new Set([
    "aether-mailer_org_id",
    "aether-mailer_server_id",
    "aether-mailer_project_id",
    "aether-mailer_environment_id",
    "aether-mailer_service_id",
    "aether-mailer_service_type",
    "aether-mailer_container_name",
]);
/** Guard against secret, high-cardinality, or unbounded label keys. */
export const isAllowedObservabilityLabelKey = (key) => OBSERVABILITY_LABEL_KEYS.has(key);
export const toObservabilityLabels = (ref) => {
    const labels = {};
    if (ref.organizationId)
        labels.aether-mailer_org_id = ref.organizationId;
    if (ref.serverId)
        labels.aether-mailer_server_id = ref.serverId;
    if (ref.projectId)
        labels.aether-mailer_project_id = ref.projectId;
    if (ref.environmentId)
        labels.aether-mailer_environment_id = ref.environmentId;
    if (ref.serviceId)
        labels.aether-mailer_service_id = ref.serviceId;
    if (ref.serviceType)
        labels.aether-mailer_service_type = ref.serviceType;
    if (ref.containerName)
        labels.aether-mailer_container_name = ref.containerName;
    return labels;
};
export const isFreshSample = (lastScrapeAt, thresholdSeconds, nowMs = Date.now()) => {
    if (!lastScrapeAt)
        return false;
    const parsed = Date.parse(lastScrapeAt);
    if (!Number.isFinite(parsed))
        return false;
    return nowMs - parsed <= thresholdSeconds * 1000;
};
export const EMPTY_CAPABILITIES = {
    prometheus: false,
    grafana: false,
    targets: false,
    alerts: false,
    rules: false,
    dashboards: false,
    externalLabels: false,
};
