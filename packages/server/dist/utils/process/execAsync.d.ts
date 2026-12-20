export declare class WriteFileRemoteError extends Error {
    readonly context: {
        remotePath: string;
        serverId: string;
        originalError: Error;
    };
    constructor(message: string, context: {
        remotePath: string;
        serverId: string;
        originalError: Error;
    });
}
export { ExecError } from "./ExecError.js";
export declare const execAsync: (command: string, options?: {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    shell?: string;
    /** Kills the child after this delay. Undefined means no limit. */
    timeoutMs?: number;
}) => Promise<{
    stdout: string;
    stderr: string;
}>;
interface ExecOptions {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
}
export declare const execAsyncStream: (command: string, onData?: (data: string) => void, options?: ExecOptions) => Promise<{
    stdout: string;
    stderr: string;
}>;
export declare const execFileAsync: (command: string, args: string[], options?: {
    input?: string;
}) => Promise<{
    stdout: string;
    stderr: string;
}>;
export declare const execAsyncRemote: (serverId: string | null, command: string, onData?: (data: string) => void, stdin?: string) => Promise<{
    stdout: string;
    stderr: string;
}>;
export { remoteWriteCapabilities } from "./remote-sftp.js";
/**
 * Publish a temp file to its destination.
 * - Replacement uses `posix-rename@openssh.com` when advertised, which has
 *   POSIX atomic replace semantics. Without it we try the server's standard
 *   rename (OpenSSH maps it to rename(2)); if that fails the destination is
 *   left untouched and the error is reported. An operational destination is
 *   never deleted before the replacement is safely published.
 * - Exclusive creation uses `hardlink@openssh.com` to publish the completed
 *   temp file atomically and fail on existing destinations, or O_EXCL open
 *   directly on the final path when the extension is unavailable.
 */
export declare const writeFileRemote: (serverId: string, remotePath: string, content: string, exclusive?: boolean) => Promise<void>;
export declare const sleep: (ms: number) => Promise<unknown>;
