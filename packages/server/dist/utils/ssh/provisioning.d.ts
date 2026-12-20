import { type SshConnectOptions, type SshHostKeyOptions, type SshSession, type SshHostKeyFingerprint } from "./client.js";
/** Comment appended to the generated key so it can be recognized later. */
export declare const MANAGED_KEY_COMMENT = "aether-mailer";
export type SshPrivilegeMode = "root" | "sudo" | "none";
export interface SshPrivilege {
    mode: SshPrivilegeMode;
    /** Remote home directory of the authenticated account. */
    home: string;
}
export interface SshPasswordTarget {
    host: string;
    port?: number;
    username: string;
    password: string;
    connectTimeoutMs?: number;
    commandTimeoutMs?: number;
    hostKey?: SshHostKeyOptions;
}
/**
 * Prints `<mode>:<home>` for the authenticated account. Uses `sudo -n true`
 * (non-interactive) so we never hang on a password prompt, and `getent` to
 * resolve the real home directory even when `sudo` rewrites `$HOME`.
 */
export declare const buildPrivilegeProbeCommand: () => string;
/** Parses the output of {@link buildPrivilegeProbeCommand}. */
export declare const parsePrivilegeProbe: (output: string) => SshPrivilege;
/** Resolves how (and where) Aether Mailer's key should be installed. */
export declare const detectSshPrivilege: (session: SshSession) => Promise<SshPrivilege>;
/**
 * Builds an idempotent command that appends `publicKey` to the account's
 * `authorized_keys`, creating `~/.ssh` with the ownership/permissions OpenSSH
 * requires. Credentials never appear in the command; only the base64-encoded
 * public key does.
 */
export declare const buildInstallPublicKeyCommand: ({ publicKey, home, sudo, }: {
    publicKey: string;
    home: string;
    sudo: boolean;
}) => string;
/**
 * Builds a command that removes `publicKey` from the account's
 * `authorized_keys`, leaving every other key untouched.
 */
export declare const buildRemovePublicKeyCommand: ({ publicKey, home, sudo, }: {
    publicKey: string;
    home: string;
    sudo: boolean;
}) => string;
/**
 * Tests SSH connectivity with a password: reaches the host, authenticates,
 * and resolves the account privileges without modifying anything. The
 * negotiated host key fingerprint is returned for display/verification.
 */
export declare const testSshConnection: (target: SshPasswordTarget) => Promise<{
    hostKey: SshHostKeyFingerprint | undefined;
    privilege: SshPrivilege;
}>;
/**
 * Connects with a password, validates the account can manage its own SSH
 * configuration (root or passwordless sudo), then installs `publicKey`
 * idempotently. Returns the host key fingerprint so the caller can persist or
 * display it.
 */
export declare const provisionSshKey: (target: SshPasswordTarget & {
    publicKey: string;
}) => Promise<{
    hostKey: SshHostKeyFingerprint | undefined;
    privilege: SshPrivilege;
}>;
/** Best-effort removal of a previously installed public key. */
export declare const removeSshKey: (target: SshPasswordTarget & {
    publicKey: string;
}) => Promise<void>;
export interface SshKeyVerificationTarget {
    host: string;
    port?: number;
    username: string;
    privateKey: string;
    connectTimeoutMs?: number;
    hostKey?: SshHostKeyOptions;
    clientFactory?: SshConnectOptions["clientFactory"];
}
/**
 * Opens a *second* SSH connection using the generated private key and runs a
 * harmless command. Onboarding must only succeed after this resolves, proving
 * the installed key actually grants access.
 */
export declare const verifyKeyBasedConnection: (target: SshKeyVerificationTarget) => Promise<SshHostKeyFingerprint | undefined>;
