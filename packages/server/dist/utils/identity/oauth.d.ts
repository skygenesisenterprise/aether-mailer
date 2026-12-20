/**
 * Social (OAuth 2.0) adapter.
 *
 * Some sources expose neither OIDC nor SAML. GitHub is the first: it only
 * speaks plain OAuth 2.0, returns its token as JSON only when asked to, and
 * splits the profile across `/user` and `/user/emails` (the email is private by
 * default). All of that vendor knowledge lives in a descriptor registry, so
 * supporting another social source is a new entry rather than a new flow.
 *
 * The client secret is never logged or returned.
 */
import { type IdentityOauthConfig } from "../../db/schema/sso.js";
export type { IdentityOauthConfig };
/** Identity resolved from a social source. Never includes the access token. */
export interface SocialAuthenticatedUser {
    /** Stable account id reported by the source. */
    id: string;
    email: string;
    name: string;
}
export interface SocialProviderDescriptor {
    label: string;
    authorizationUrl: string;
    tokenUrl: string;
    /** Base API URL, used by the health probe to prove reachability. */
    apiUrl: string;
    defaultScopes: string[];
    /** Reads the profile for an access token, resolving a usable email. */
    loadProfile: (accessToken: string) => Promise<SocialAuthenticatedUser | null>;
}
export declare const socialProviderDescriptors: Record<IdentityOauthConfig["provider"], SocialProviderDescriptor>;
/**
 * Reads a stored social configuration. Tolerates the schema `default()`s so a
 * partially stored config still parses.
 */
export declare const parseOauthConfig: (config: string | null) => IdentityOauthConfig | null;
export declare const socialProviderDescriptor: (config: IdentityOauthConfig) => SocialProviderDescriptor;
export declare const socialScopes: (config: IdentityOauthConfig) => string[];
/** Authorization URL the browser is sent to, with the CSRF `state` attached. */
export declare const buildSocialAuthorizeUrl: (input: {
    config: IdentityOauthConfig;
    redirectUri: string;
    state: string;
}) => string;
/**
 * Exchanges the authorization code for an access token. Returns `null` when the
 * source rejects the exchange (bad secret, replayed code, revoked app).
 */
export declare const exchangeSocialCode: (input: {
    config: IdentityOauthConfig;
    code: string;
    redirectUri: string;
}) => Promise<string | null>;
export declare const fetchSocialUser: (input: {
    config: IdentityOauthConfig;
    accessToken: string;
}) => Promise<SocialAuthenticatedUser | null>;
/**
 * Proves the source is reachable. Its API is public, so this only checks
 * network reachability and a well-formed response — the credentials themselves
 * are exercised by the authorization round-trip.
 */
export declare const testSocialConnection: (config: IdentityOauthConfig) => Promise<{
    connected: boolean;
    message: string;
}>;
