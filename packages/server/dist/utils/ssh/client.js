import { createHash } from "node:crypto";
import { Client } from "ssh2";
import { SshError, categorizeSshErrorLevel } from "./errors.js";
/** Default connection (TCP + handshake) timeout, in milliseconds. */
export const DEFAULT_CONNECT_TIMEOUT_MS = 30_000;
/** Default remote command timeout, in milliseconds. */
export const DEFAULT_COMMAND_TIMEOUT_MS = 120_000;
/** Computes the SSH host key fingerprints from the raw public key blob. */
export const computeHostKeyFingerprint = (key) => {
    const sha256 = createHash("sha256")
        .update(key)
        .digest("base64")
        .replace(/=+$/, "");
    const md5 = createHash("md5")
        .update(key)
        .digest("hex")
        .replace(/(..)(?=.)/g, "$1:");
    return { sha256: `SHA256:${sha256}`, md5: `MD5:${md5}` };
};
const rawErrorMessage = (error) => error instanceof Error ? error.message : undefined;
/**
 * Opens an SSH connection. Resolves with a session once authentication
 * succeeds; every failure (network, timeout, authentication, host key) is
 * rejected as a categorized {@link SshError} and leaves no dangling socket or
 * timer behind.
 */
export const connectSsh = (options) => {
    const connectTimeoutMs = options.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;
    const commandTimeoutMs = options.commandTimeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS;
    const policy = options.hostKey?.policy ?? "trust-on-first-use";
    const interactivePassword = options.auth.method === "password" ? options.auth.password : undefined;
    const baseDetails = {
        host: options.host,
        port: options.port ?? 22,
        username: options.username,
    };
    const client = (options.clientFactory ?? (() => new Client()))();
    let hostKey;
    let hostKeyRejected = false;
    let settled = false;
    let sessionEnded = false;
    const commandTimers = new Set();
    const clearCommandTimers = () => {
        for (const timer of commandTimers)
            clearTimeout(timer);
        commandTimers.clear();
    };
    const endSession = () => {
        if (sessionEnded)
            return;
        sessionEnded = true;
        clearCommandTimers();
        try {
            client.end();
        }
        catch {
            // Never let a cleanup failure mask the original result.
        }
    };
    const classifyError = (error) => {
        if (hostKeyRejected) {
            return new SshError({
                ...baseDetails,
                category: "host-key",
                cause: error,
                detail: hostKey
                    ? `received ${hostKey.sha256}`
                    : "host key did not match the trusted fingerprint",
            });
        }
        const level = typeof error === "object" && error !== null && "level" in error
            ? String(error.level)
            : undefined;
        const code = typeof error === "object" && error !== null && "code" in error
            ? String(error.code)
            : level;
        return new SshError({
            ...baseDetails,
            category: categorizeSshErrorLevel(level),
            code,
            cause: error,
            // Deliberately do not include the raw message: some ssh2 messages
            // embed the host or the attempted authentication method.
            detail: level ? `ssh2 level: ${level}` : undefined,
        });
    };
    return new Promise((resolve, reject) => {
        let connectTimer;
        const settleWith = (error) => {
            if (settled)
                return;
            settled = true;
            if (connectTimer)
                clearTimeout(connectTimer);
            endSession();
            reject(error);
        };
        connectTimer = setTimeout(() => {
            if (settled)
                return;
            hostKeyRejected = false;
            settleWith(new SshError({
                ...baseDetails,
                category: "timeout",
                code: "ETIMEDOUT",
                detail: `connection timed out after ${connectTimeoutMs}ms`,
            }));
        }, connectTimeoutMs);
        client
            .once("ready", () => {
            if (settled)
                return;
            settled = true;
            if (connectTimer)
                clearTimeout(connectTimer);
            resolve({
                get hostKey() {
                    return hostKey;
                },
                exec: (command, commandOptions) => new Promise((resolveExec, rejectExec) => {
                    let stdout = "";
                    let stderr = "";
                    let execSettled = false;
                    let stream;
                    const finish = (error) => {
                        if (execSettled)
                            return;
                        execSettled = true;
                        clearTimeout(commandTimer);
                        commandTimers.delete(commandTimer);
                        if (error)
                            rejectExec(error);
                        else
                            resolveExec({ stdout, stderr, code: 0 });
                    };
                    const commandTimer = setTimeout(() => {
                        try {
                            stream?.close();
                        }
                        catch {
                            // ignore
                        }
                        finish(new SshError({
                            ...baseDetails,
                            category: "timeout",
                            code: "ETIMEDOUT",
                            command,
                            detail: `command timed out after ${commandOptions?.timeoutMs ?? commandTimeoutMs}ms`,
                        }));
                    }, commandOptions?.timeoutMs ?? commandTimeoutMs);
                    commandTimers.add(commandTimer);
                    client.exec(command, (error, channel) => {
                        if (error) {
                            finish(new SshError({
                                ...baseDetails,
                                category: "command",
                                command,
                                code: typeof error.code === "string"
                                    ? String(error.code)
                                    : undefined,
                                cause: error,
                                detail: rawErrorMessage(error),
                            }));
                            return;
                        }
                        stream = channel;
                        channel
                            .once("close", (code) => {
                            if (execSettled)
                                return;
                            if (code === 0 || code === null) {
                                finish();
                            }
                            else {
                                finish(new SshError({
                                    ...baseDetails,
                                    category: "command",
                                    command,
                                    code: String(code),
                                    detail: stderr.trim() ||
                                        `command exited with code ${code}`,
                                }));
                            }
                        })
                            .on("data", (data) => {
                            const chunk = data.toString();
                            stdout += chunk;
                            commandOptions?.onData?.(chunk);
                        });
                        channel.stderr.on("data", (data) => {
                            const chunk = data.toString();
                            stderr += chunk;
                            commandOptions?.onData?.(chunk);
                        });
                    });
                }),
                end: endSession,
            });
        })
            .once("error", (error) => settleWith(classifyError(error)))
            .on("keyboard-interactive", (_name, _instructions, _lang, prompts, finish) => {
            finish(prompts.map(() => interactivePassword ?? ""));
        })
            .connect({
            host: options.host,
            port: options.port ?? 22,
            username: options.username,
            ...(options.auth.method === "password"
                ? {
                    password: options.auth.password,
                    tryKeyboard: true,
                }
                : {
                    privateKey: options.auth.privateKey,
                    passphrase: options.auth.passphrase,
                }),
            readyTimeout: connectTimeoutMs,
            hostVerifier: (key) => {
                const fingerprint = computeHostKeyFingerprint(key);
                hostKey = fingerprint;
                options.onHostKey?.(fingerprint);
                if (policy === "strict") {
                    const known = options.hostKey?.knownFingerprintSha256;
                    if (!known || known !== fingerprint.sha256) {
                        hostKeyRejected = true;
                        return false;
                    }
                }
                return true;
            },
        });
    });
};
/**
 * Connects, runs `fn`, and always tears the connection down. This is the
 * preferred entry point for one-shot provisioning/validation operations.
 */
export const withSshSession = async (options, fn) => {
    const session = await connectSsh(options);
    try {
        const result = await fn(session);
        return { result, hostKey: session.hostKey };
    }
    finally {
        session.end();
    }
};
