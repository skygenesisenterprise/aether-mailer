import { createAccessControl } from "better-auth/plugins/access";
/**
 * Aether Mailer Access Control Statements
 *
 * Defines all resources and their possible actions across the platform.
 * The first 5 (organization, member, invitation, team, ac) are better-auth defaults
 * used internally by the organization plugin.
 * The rest are Aether Mailer-specific resources.
 *
 * Aether Mailer self-hosted exposes every resource below to every edition: access is
 * decided by the user's role (static role or custom role), never by a license.
 */
export const statements = {
    // better-auth organization plugin defaults
    organization: ["update", "delete"],
    member: ["read", "create", "update", "delete"],
    invitation: ["create", "cancel"],
    team: ["create", "update", "delete"],
    ac: ["create", "read", "update", "delete"],
    // Aether Mailer core resources
    // `update` covers project-level settings such as resource quotas, which
    // must not be changeable by members who only have service-level access.
    project: ["create", "update", "delete"],
    service: ["create", "read", "delete"],
    environment: ["create", "read", "delete"],
    docker: ["read"],
    sshKeys: ["read", "create", "delete"],
    gitProviders: ["read", "create", "delete"],
    traefikFiles: ["read", "write"],
    api: ["read"],
    billing: ["read", "manage"],
    // Service-level resources — only assignable via custom roles
    volume: ["read", "create", "delete"],
    deployment: ["read", "create", "cancel"],
    envVars: ["read", "write"],
    projectEnvVars: ["read", "write"],
    environmentEnvVars: ["read", "write"],
    server: ["read", "create", "delete", "terminal"],
    registry: ["read", "create", "delete"],
    certificate: ["read", "create", "update", "delete"],
    backup: ["read", "create", "update", "delete", "restore"],
    volumeBackup: ["read", "create", "update", "delete", "restore"],
    schedule: ["read", "create", "update", "delete"],
    domain: ["read", "create", "delete"],
    destination: ["read", "create", "delete"],
    objectStorage: ["read", "create", "update", "delete"],
    notification: ["read", "create", "update", "delete"],
    tag: ["read", "create", "update", "delete"],
    logs: ["read"],
    monitoring: ["read"],
    auditLog: ["read"],
    vaultProvider: ["read", "create", "update", "delete"],
    dnsProvider: ["read", "create", "update", "delete"],
    aiProvider: ["read", "create", "update", "delete"],
    networkProvider: ["read", "create", "update", "delete"],
    // Traffic Manager: reading the traffic/audience reports, and configuring the
    // watched properties and their collection sources.
    traffic: ["read", "write"],
    // Community: reading the open-source activity of the tracked GitHub
    // repositories, and managing the sources each repository is followed through.
    community: ["read", "write"],
};
export const ac = createAccessControl(statements);
/**
 * Owner role — full access to everything
 */
export const ownerRole = ac.newRole({
    organization: ["update", "delete"],
    member: ["read", "create", "update", "delete"],
    invitation: ["create", "cancel"],
    team: ["create", "update", "delete"],
    ac: ["create", "read", "update", "delete"],
    project: ["create", "update", "delete"],
    service: ["create", "read", "delete"],
    environment: ["create", "read", "delete"],
    docker: ["read"],
    sshKeys: ["read", "create", "delete"],
    gitProviders: ["read", "create", "delete"],
    traefikFiles: ["read", "write"],
    api: ["read"],
    billing: ["read", "manage"],
    networkProvider: ["read", "create", "update", "delete"],
    traffic: ["read", "write"],
    community: ["read", "write"],
    volume: ["read", "create", "delete"],
    deployment: ["read", "create", "cancel"],
    envVars: ["read", "write"],
    projectEnvVars: ["read", "write"],
    environmentEnvVars: ["read", "write"],
    server: ["read", "create", "delete", "terminal"],
    registry: ["read", "create", "delete"],
    certificate: ["read", "create", "update", "delete"],
    backup: ["read", "create", "update", "delete", "restore"],
    volumeBackup: ["read", "create", "update", "delete", "restore"],
    schedule: ["read", "create", "update", "delete"],
    domain: ["read", "create", "delete"],
    destination: ["read", "create", "delete"],
    objectStorage: ["read", "create", "update", "delete"],
    notification: ["read", "create", "update", "delete"],
    tag: ["read", "create", "update", "delete"],
    logs: ["read"],
    monitoring: ["read"],
    auditLog: ["read"],
    vaultProvider: ["read", "create", "update", "delete"],
    dnsProvider: ["read", "create", "update", "delete"],
    aiProvider: ["read", "create", "update", "delete"],
});
/**
 * Admin role — same as owner but cannot delete the organization
 */
export const adminRole = ac.newRole({
    organization: ["update"],
    member: ["read", "create", "update", "delete"],
    invitation: ["create", "cancel"],
    team: ["create", "update", "delete"],
    ac: ["create", "read", "update", "delete"],
    project: ["create", "update", "delete"],
    service: ["create", "read", "delete"],
    environment: ["create", "read", "delete"],
    docker: ["read"],
    sshKeys: ["read", "create", "delete"],
    gitProviders: ["read", "create", "delete"],
    traefikFiles: ["read", "write"],
    api: ["read"],
    billing: ["read", "manage"],
    networkProvider: ["read", "create", "update", "delete"],
    traffic: ["read", "write"],
    community: ["read", "write"],
    volume: ["read", "create", "delete"],
    deployment: ["read", "create", "cancel"],
    envVars: ["read", "write"],
    projectEnvVars: ["read", "write"],
    environmentEnvVars: ["read", "write"],
    server: ["read", "create", "delete", "terminal"],
    registry: ["read", "create", "delete"],
    certificate: ["read", "create", "update", "delete"],
    backup: ["read", "create", "update", "delete", "restore"],
    volumeBackup: ["read", "create", "update", "delete", "restore"],
    schedule: ["read", "create", "update", "delete"],
    domain: ["read", "create", "delete"],
    destination: ["read", "create", "delete"],
    objectStorage: ["read", "create", "update", "delete"],
    notification: ["read", "create", "update", "delete"],
    tag: ["read", "create", "update", "delete"],
    logs: ["read"],
    monitoring: ["read"],
    auditLog: ["read"],
    vaultProvider: ["read", "create", "update", "delete"],
    dnsProvider: ["read", "create", "update", "delete"],
    aiProvider: ["read", "create", "update", "delete"],
});
/**
 * Member role — read-only base permissions.
 * Members can read projects/services/environments they have access to,
 * but cannot create, delete, or access admin resources.
 */
export const memberRole = ac.newRole({
    organization: [],
    member: [],
    invitation: [],
    team: [],
    ac: ["read"],
    project: [],
    service: ["read"],
    environment: ["read"],
    docker: [],
    sshKeys: [],
    gitProviders: [],
    traefikFiles: [],
    api: [],
    billing: [],
    // Service-level resources — member can do everything within services they have access to
    volume: ["read", "create", "delete"],
    deployment: ["read", "create", "cancel"],
    envVars: ["read", "write"],
    projectEnvVars: ["read", "write"],
    environmentEnvVars: ["read", "write"],
    backup: ["read", "create", "update", "delete", "restore"],
    volumeBackup: ["read", "create", "update", "delete", "restore"],
    schedule: ["read", "create", "update", "delete"],
    domain: ["read", "create", "delete"],
    logs: ["read"],
    monitoring: ["read"],
    // Org-level resources — member cannot manage these
    server: [],
    registry: [],
    certificate: [],
    destination: [],
    objectStorage: [],
    notification: [],
    tag: ["read"],
    auditLog: [],
    // Members need provider/secret names for env editor autocomplete; values are never exposed
    vaultProvider: ["read"],
    dnsProvider: [],
    // Members may use enabled AI providers in product features, but cannot
    // manage their credentials from Settings.
    aiProvider: ["read"],
    networkProvider: [],
    // Members may read the traffic reports, never configure collectors.
    traffic: ["read"],
    // Members may read the community activity, never manage its sources.
    community: ["read"],
});
