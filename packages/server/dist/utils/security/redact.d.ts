/**
 * Central secret-redaction policy.
 *
 * Every log line, error message, notification payload and API response that can
 * carry user-supplied connection data (S3/rclone credentials, database
 * passwords, registry tokens, SSH keys, secret-provider values) must pass
 * through this module. Keeping the patterns here avoids per-provider ad hoc
 * expressions and makes the policy testable in one place.
 *
 * The goal is to preserve diagnostic context: flags, exit codes, container ids,
 * hosts and error reasons stay readable while only the secret *values* are
 * replaced with `[REDACTED]`.
 */
export declare const REDACTED = "[REDACTED]";
export declare const redactSecrets: (input: string) => string;
/**
 * Mask exact secret values that were collected at runtime (for example the S3
 * keys of a destination). Useful when the value appears outside any `key=value`
 * context, such as a raw CLI error that embeds only the secret.
 */
export declare const redactSecretValues: (input: string, values: Iterable<string | null | undefined>) => string;
/**
 * Recursively redact a structured value (log context, notification payload,
 * audit metadata). Returns a copy: callers' objects are never mutated.
 */
export declare const redactObject: <T>(value: T) => T;
/**
 * Normalize an unknown thrown value into a redacted message, keeping the
 * original error type/stack available to the caller for non-secret diagnostics.
 */
export declare const safeErrorMessage: (error: unknown) => string;
export declare const createRedactingLineBuffer: () => {
    push(chunk: string): string;
    flush(): string;
};
