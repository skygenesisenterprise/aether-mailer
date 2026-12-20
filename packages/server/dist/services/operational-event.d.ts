import { type OperationalEventCategory, type OperationalEventSeverity } from "../db/schema/index.js";
export interface PublishOperationalEventInput {
    organizationId: string;
    category: OperationalEventCategory;
    severity: OperationalEventSeverity;
    title: string;
    message: string;
    fingerprint: string;
    requiresAction?: boolean;
    resourceType?: string;
    resourceId?: string;
    resourceName?: string;
    resourceHref?: string;
}
export declare function publishOperationalEvent(event: PublishOperationalEventInput): Promise<void>;
export declare function resolveOperationalEvent(organizationId: string, fingerprint: string): Promise<void>;
