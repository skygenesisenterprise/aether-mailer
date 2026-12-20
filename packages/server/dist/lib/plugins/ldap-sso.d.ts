import type { BetterAuthPlugin } from "better-auth";
/**
 * LDAP / Active Directory sign-in.
 *
 * Adds a `/sign-in/ldap` endpoint that verifies the submitted credentials
 * against the configured directory, provisions the better-auth user (JIT) and
 * opens a session — the directory is the authority, mirroring how the SSO
 * plugin turns an external identity into a local session.
 */
export declare const ldapSso: () => BetterAuthPlugin;
