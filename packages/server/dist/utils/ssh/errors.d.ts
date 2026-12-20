/**
 * Structured SSH failure categories.
 *
 * The SSH connection/provisioning layer never surfaces raw ssh2 errors (which
 * can contain host, credential or command output) to callers. Instead every
 * failure is wrapped in an {@link SshError} carrying one of these categories,
 * so the API/UI can present an actionable message and diagnostics without ever
 * leaking a password, private key or host detail.
 */
export type SshFailureCategory = "configuration" | "network" | "timeout" | "authentication" | "host-key" | "authorization" | "command" | "unknown";
/** Human readable, safe-to-display message for a failure category. */
export declare const getSshFailureMessage: (category: SshFailureCategory) => string;
/** Maps an ssh2 error `level` to one of our failure categories. */
export declare const categorizeSshErrorLevel: (level: string | undefined) => SshFailureCategory;
export interface SshErrorDetails {
    category: SshFailureCategory;
    /** Stable machine readable code, e.g. "ETIMEDOUT". Never contains secrets. */
    code?: string;
    host?: string;
    port?: number;
    username?: string;
    /** The remote command that failed, when the failure happened during exec. */
    command?: string;
    /** Extra, already-sanitized detail. Never pass credentials or key material. */
    detail?: string;
    /** Overrides the default category message. Must not contain secrets. */
    message?: string;
    /** The underlying error/cause. Never serialized by {@link SshError.toSafeJSON}. */
    cause?: unknown;
}
/**
 * Error thrown by the SSH layer. Extends `Error` so it can bubble through tRPC,
 * but exposes a category plus a secrets-free serialization for diagnostics.
 */
export declare class SshError extends Error {
    readonly category: SshFailureCategory;
    readonly code?: string;
    readonly host?: string;
    readonly port?: number;
    readonly username?: string;
    readonly command?: string;
    readonly detail?: string;
    constructor(details: SshErrorDetails);
    /** Diagnostics payload that is guaranteed not to leak credentials/keys. */
    toSafeJSON(): {
        name: string;
        category: SshFailureCategory;
        message: string;
        code?: string;
        host?: string;
        port?: number;
        username?: string;
        command?: string;
        detail?: string;
    };
}
/** Wraps any thrown value into an {@link SshError} without losing its category. */
export declare const toSshError: (error: unknown, fallback?: Omit<SshErrorDetails, "category"> & {
    category?: SshFailureCategory;
}) => SshError;
/** True when the thrown value is an SSH layer error (any category). */
export declare const isSshError: (error: unknown) => error is SshError;
