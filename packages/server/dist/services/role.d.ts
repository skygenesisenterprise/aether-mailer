/**
 * Resolves the role a new organization member should receive by default.
 *
 * Static roles are returned as-is. Custom roles are resolved only when they
 * actually exist for the organization, otherwise the member falls back to
 * `member`.
 */
export declare const resolveOrganizationDefaultRole: (organizationId: string) => Promise<string>;
