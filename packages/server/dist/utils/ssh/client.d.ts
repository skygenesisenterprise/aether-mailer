import { Client } from "ssh2";
/** Default connection (TCP + handshake) timeout, in milliseconds. */
export declare const DEFAULT_CONNECT_TIMEOUT_MS = 30000;
/** Default remote command timeout, in milliseconds. */
export declare const DEFAULT_COMMAND_TIMEOUT_MS = 120000;
export interface SshPasswordAuth {
    method: "password";
    /**
     * The password is also used to answer keyboard-interactive/PAM prompts, so
     * servers that disable `PasswordAuthentication` in favour of
     * `KbdInteractiveAuthentication` keep working.
     */
    password: string;
}
export interface SshPrivateKeyAuth {
    method: "privateKey";
    privateKey: string;
    passphrase?: string;
}
export type SshAuth = SshPasswordAuth | SshPrivateKeyAuth;
export interface SshHostKeyFingerprint {
    /** OpenSSH-style SHA256 fingerprint, e.g. `SHA256:abc...`. */
    sha256: string;
    /** Legacy MD5 fingerprint, e.g. `MD5:aa:bb:...`. */
    md5: string;
}
export type SshHostKeyPolicy = "trust-on-first-use" | "strict";
export interface SshHostKeyOptions {
    /**
     * `trust-on-first-use` accepts an unknown host key and reports its
     * fingerprint (default). `strict` rejects any key that does not match
     * `knownFingerprintSha256`, and also rejects when the latter is missing.
     */
    policy?: SshHostKeyPolicy;
    /** Previously trusted `SHA256:...` fingerprint, required for `strict`. */
    knownFingerprintSha256?: string;
}
export interface SshConnectOptions {
    host: string;
    port?: number;
    username: string;
    auth: SshAuth;
    connectTimeoutMs?: number;
    commandTimeoutMs?: number;
    hostKey?: SshHostKeyOptions;
    /** Called once the negotiated host key fingerprint is known. */
    onHostKey?: (fingerprint: SshHostKeyFingerprint) => void;
    /** Test seam: overrides the ssh2 client factory. */
    clientFactory?: () => Client;
}
export interface SshCommandOptions {
    timeoutMs?: number;
    onData?: (chunk: string) => void;
}
export interface SshCommandResult {
    stdout: string;
    stderr: string;
    code: number | null;
}
export interface SshSession {
    /** Negotiated host key fingerprint, if the handshake reached that point. */
    readonly hostKey: SshHostKeyFingerprint | undefined;
    exec(command: string, options?: SshCommandOptions): Promise<SshCommandResult>;
    end(): void;
}
/** Computes the SSH host key fingerprints from the raw public key blob. */
export declare const computeHostKeyFingerprint: (key: Buffer) => SshHostKeyFingerprint;
/**
 * Opens an SSH connection. Resolves with a session once authentication
 * succeeds; every failure (network, timeout, authentication, host key) is
 * rejected as a categorized {@link SshError} and leaves no dangling socket or
 * timer behind.
 */
export declare const connectSsh: (options: SshConnectOptions) => Promise<SshSession>;
/**
 * Connects, runs `fn`, and always tears the connection down. This is the
 * preferred entry point for one-shot provisioning/validation operations.
 */
export declare const withSshSession: <T>(options: SshConnectOptions, fn: (session: SshSession) => Promise<T>) => Promise<{
    result: T;
    hostKey: SshHostKeyFingerprint | undefined;
}>;
