/**
 * Directory (LDAP / Active Directory) adapter.
 *
 * Talks to the directory with `ldapts`. Two operations are exposed:
 * - `testLdapConnection` binds with the configured service account and reads a
 *   single entry, used by the Console's "Test connection" action and by the
 *   health probe.
 * - `authenticateLdapUser` locates a user entry with the configured search
 *   filter and verifies the submitted password by re-binding as that DN.
 *
 * The bind password is never logged or returned.
 */
import { type IdentityLdapConfig } from "../../db/schema/sso.js";
export type { IdentityLdapConfig };
/**
 * Reads a stored LDAP configuration. Tolerates the `default()`s in the schema
 * so a partially stored config still parses.
 */
export declare const parseLdapConfig: (config: string | null) => IdentityLdapConfig | null;
/**
 * Escapes the special characters of an LDAP filter value (RFC 4515) so a
 * submitted username cannot break out of the search filter.
 */
export declare const escapeLdapFilter: (value: string) => string;
export interface LdapConnectionResult {
    connected: boolean;
    message: string;
    /** Number of user entries matched by the base search (best effort). */
    userCount: number | null;
}
/**
 * Binds with the configured service account (or anonymously) and reads the
 * base DN to prove the directory is reachable and the credentials are valid.
 */
export declare const testLdapConnection: (config: IdentityLdapConfig) => Promise<LdapConnectionResult>;
export interface LdapAuthenticatedUser {
    /** Distinguished name of the authenticated entry. */
    dn: string;
    /** Email resolved from the configured attribute. */
    email: string;
    /** Display name resolved from the configured attribute. */
    name: string;
    /** Stable identifier resolved from the configured attribute. */
    id: string;
}
/**
 * Verifies a username/password against the directory.
 *
 * Returns the resolved user on success, `null` when the credentials are
 * rejected (bad password, no matching entry, or filter problems that resolve to
 * a single ambiguous result).
 */
export declare const authenticateLdapUser: (config: IdentityLdapConfig, credentials: {
    username: string;
    password: string;
}) => Promise<LdapAuthenticatedUser | null>;
