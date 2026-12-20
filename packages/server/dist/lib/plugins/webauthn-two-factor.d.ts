import { type WebAuthnCredential } from "@simplewebauthn/server";
import type { BetterAuthPlugin } from "better-auth";
/** Values of `user.twoFactorMethod`. */
declare const TOTP_METHOD = "totp";
declare const SECURITY_KEY_METHOD = "securityKey";
export declare const WEBAUTHN_TWO_FACTOR_NO_KEY_CODE = "NO_SECURITY_KEY";
export declare const WEBAUTHN_TWO_FACTOR_NO_KEY_MESSAGE = "No security key is registered for this account. Use an authenticator code instead.";
export declare const SECURITY_KEY_REQUIRED_CODE = "SECURITY_KEY_REQUIRED";
export declare const SECURITY_KEY_DISABLED_CODE = "SECURITY_KEY_DISABLED";
export declare const TOTP_SETUP_REQUIRED_CODE = "TOTP_SETUP_REQUIRED";
export declare const LAST_SECURITY_KEY_CODE = "LAST_SECURITY_KEY";
export declare const BACKUP_CODES_UNAVAILABLE_CODE = "BACKUP_CODES_UNAVAILABLE";
export declare const QR_LOGIN_UNAVAILABLE_CODE = "QR_LOGIN_UNAVAILABLE";
export declare const QR_LOGIN_REQUEST_INVALID_CODE = "QR_LOGIN_REQUEST_INVALID";
export type TwoFactorMethod = typeof TOTP_METHOD | typeof SECURITY_KEY_METHOD;
/** What the account must present after its password. */
export interface TwoFactorMethodSummary {
    /** `null` until the account explicitly picks a factor (legacy accounts). */
    method: TwoFactorMethod | null;
    hasSecurityKey: boolean;
    hasTotp: boolean;
    backupCodesRemaining: number;
}
export interface WebAuthnRequestContext {
    /** Relying party ID: the host the credential is scoped to. */
    rpID: string;
    /** Exact origin the browser assertion must have been produced for. */
    origin: string;
}
/** Safe projection of a security key, never the public key or counter. */
export interface SecurityKeySummary {
    id: string;
    name: string | null;
    deviceType: string;
    backedUp: boolean;
    createdAt: string | null;
    aaguid: string | null;
}
interface SecurityKeyRow {
    id: string;
    userId: string;
    name: string | null;
    credentialID: string;
    publicKey: string;
    counter: number;
    deviceType: string;
    backedUp: boolean;
    transports: string | null;
    createdAt: Date | string | null;
    aaguid: string | null;
}
/**
 * Resolves the relying party ID and the origin an assertion must match.
 *
 * WebAuthn scopes a credential to the host the browser opened, so the request
 * origin is authoritative: a dashboard reached through a reverse proxy, a
 * tunnel or `127.0.0.1` instead of the configured `BETTER_AUTH_URL` must still
 * be able to register and use security keys. A configured relying party ID is
 * honoured when it covers the origin.
 * Returns `null` when the request cannot be trusted: no origin, a missing
 * secure context (plain HTTP outside loopback), a pinned relying party that
 * does not cover the origin, or an unparsable origin.
 */
export declare const resolveWebAuthnRequestContext: (input: {
    configuredRpID?: string;
    requestOrigin?: string | null;
}) => WebAuthnRequestContext | null;
/** Splits the comma-separated `transports` column stored on the credential. */
export declare const parseCredentialTransports: (value: string | null) => WebAuthnCredential["transports"];
export declare const toWebAuthnCredential: (row: {
    credentialID: string;
    publicKey: string;
    counter: number;
    transports: string | null;
}) => WebAuthnCredential;
export declare const toSecurityKeySummary: (row: SecurityKeyRow) => SecurityKeySummary;
/**
 * Security keys as a second factor.
 *
 * `/two-factor/verify-totp` accepts a short code; this plugin adds
 * `/webauthn-2fa/generate-options` and `/webauthn-2fa/verify`, which reuse the
 * same pending two-factor cookie, so either factor completes the same password
 * step. Keys are registered here too (`/webauthn-2fa/keys/*`): there is no
 * passwordless sign-in path, so a credential can only be used after the
 * password.
 */
export declare const webauthnTwoFactor: () => BetterAuthPlugin;
export {};
