import { exec, execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import util from "node:util";
import { findServerById } from "../../services/server.js";
import { Client } from "ssh2";
import { ExecError } from "./ExecError.js";
import { remoteWriteCapabilities } from "./remote-sftp.js";
export class WriteFileRemoteError extends Error {
    context;
    constructor(message, context) {
        super(message);
        this.context = context;
        this.name = "WriteFileRemoteError";
    }
}
// Re-export ExecError for easier imports
export { ExecError } from "./ExecError.js";
const execAsyncBase = util.promisify(exec);
export const execAsync = async (command, options) => {
    try {
        const { timeoutMs, ...execOptions } = options ?? {};
        const result = await execAsyncBase(command, {
            ...execOptions,
            timeout: timeoutMs,
        });
        return {
            stdout: result.stdout.toString(),
            stderr: result.stderr.toString(),
        };
    }
    catch (error) {
        if (error instanceof Error) {
            // @ts-expect-error - exec error has these properties
            const exitCode = error.code;
            // @ts-expect-error
            const stdout = error.stdout?.toString() || "";
            // @ts-expect-error
            const stderr = error.stderr?.toString() || "";
            throw new ExecError(`Command execution failed: ${error.message}`, {
                command,
                stdout,
                stderr,
                exitCode,
                originalError: error,
            });
        }
        throw error;
    }
};
export const execAsyncStream = (command, onData, options = {}) => {
    return new Promise((resolve, reject) => {
        let stdoutComplete = "";
        let stderrComplete = "";
        const childProcess = exec(command, options, (error) => {
            if (error) {
                reject(new ExecError(`Command execution failed: ${error.message}`, {
                    command,
                    stdout: stdoutComplete,
                    stderr: stderrComplete,
                    exitCode: error.code,
                    originalError: error,
                }));
                return;
            }
            resolve({ stdout: stdoutComplete, stderr: stderrComplete });
        });
        childProcess.stdout?.on("data", (data) => {
            const stringData = data.toString();
            stdoutComplete += stringData;
            if (onData) {
                onData(stringData);
            }
        });
        childProcess.stderr?.on("data", (data) => {
            const stringData = data.toString();
            stderrComplete += stringData;
            if (onData) {
                onData(stringData);
            }
        });
        childProcess.on("error", (error) => {
            console.log(error);
            reject(new ExecError(`Command execution error: ${error.message}`, {
                command,
                stdout: stdoutComplete,
                stderr: stderrComplete,
                originalError: error,
            }));
        });
    });
};
export const execFileAsync = async (command, args, options = {}) => {
    const child = execFile(command, args);
    if (options.input && child.stdin) {
        child.stdin.write(options.input);
        child.stdin.end();
    }
    return new Promise((resolve, reject) => {
        let stdout = "";
        let stderr = "";
        child.stdout?.on("data", (data) => {
            stdout += data.toString();
        });
        child.stderr?.on("data", (data) => {
            stderr += data.toString();
        });
        child.on("close", (code) => {
            if (code === 0) {
                resolve({ stdout, stderr });
            }
            else {
                reject(new Error(`Command failed with code ${code}. Stderr: ${stderr}`));
            }
        });
        child.on("error", reject);
    });
};
export const execAsyncRemote = async (serverId, command, onData, stdin) => {
    if (!serverId)
        return { stdout: "", stderr: "" };
    const server = await findServerById(serverId);
    if (!server.sshKeyId || !server.sshKey?.privateKey) {
        throw new Error("This server has no usable SSH private key. Reconnect it from Settings → Servers before deploying.");
    }
    let stdout = "";
    let stderr = "";
    return new Promise((resolve, reject) => {
        const conn = new Client();
        conn
            .once("ready", () => {
            conn.exec(command, (err, stream) => {
                if (err) {
                    onData?.(err.message);
                    conn.end();
                    reject(new ExecError(`Remote command execution failed: ${err.message}`, {
                        command,
                        serverId,
                        originalError: err,
                    }));
                    return;
                }
                if (stdin !== undefined)
                    stream.end(stdin);
                stream
                    .on("close", (code, _signal) => {
                    conn.end();
                    // Some SSH servers report `null` instead of `0` when a command
                    // exits normally. Treat both as success.
                    if (code === 0 || code === null) {
                        resolve({ stdout, stderr });
                    }
                    else {
                        reject(new ExecError(`Remote command failed with exit code ${code}`, {
                            command,
                            stdout,
                            stderr,
                            exitCode: code,
                            serverId,
                        }));
                    }
                })
                    .on("data", (data) => {
                    stdout += data.toString();
                    onData?.(data.toString());
                })
                    .stderr.on("data", (data) => {
                    stderr += data.toString();
                    onData?.(data.toString());
                });
            });
        })
            .on("error", (err) => {
            conn.end();
            if (err.level === "client-authentication") {
                const technicalDetail = `Error: ${err.message} ${err.level}`;
                const friendlyMessage = [
                    "",
                    "❌ Couldn't connect to your server — the SSH key was not accepted.",
                    "",
                    "This usually means the key doesn't match what's on the server, or the key format is invalid.",
                    "",
                    `Technical details: ${technicalDetail}`,
                    "",
                    "💡 Hints:",
                    "  • Check that the SSH key you added in Aether Mailer is the same one installed on the server (e.g. in ~/.ssh/authorized_keys).",
                    "  • Try generating a new SSH key in Aether Mailer and add only the public key to the server, then try again.",
                    "  • Make sure to follow the instructions on the Setup Server Button on the SSH Keys tab and then click on deployments tab and check the logs for more details.",
                ].join("\n");
                onData?.(friendlyMessage);
                reject(new ExecError(`Authentication failed: Invalid SSH private key. ${friendlyMessage}`, {
                    command,
                    serverId,
                    originalError: err,
                }));
            }
            else {
                const errorMsg = `SSH connection error: ${err.message}`;
                onData?.(errorMsg);
                reject(new ExecError(errorMsg, {
                    command,
                    serverId,
                    originalError: err,
                }));
            }
        })
            .connect({
            host: server.ipAddress,
            port: server.port,
            username: server.username,
            privateKey: server.sshKey?.privateKey,
            timeout: 99999,
        });
    });
};
export { remoteWriteCapabilities } from "./remote-sftp.js";
const sftpExtensions = (sftp) => sftp._extensions;
const unlinkQuiet = (sftp, filePath) => new Promise((resolve) => {
    sftp.unlink(filePath, () => resolve());
});
const closeQuiet = (sftp, handle) => new Promise((resolve) => {
    sftp.close(handle, () => resolve());
});
/**
 * Exclusive creation without the OpenSSH hardlink extension. The destination
 * is opened with O_EXCL ("wx") so a concurrent creator cannot be overwritten.
 * If writing fails after creation the incomplete destination is removed.
 */
const writeExclusiveFinal = (sftp, remotePath, content) => new Promise((resolve, reject) => {
    sftp.open(remotePath, "wx", { mode: 0o600 }, (openErr, handle) => {
        if (openErr) {
            reject(openErr);
            return;
        }
        const data = Buffer.from(content, "utf8");
        let offset = 0;
        const writeNext = () => {
            const length = Math.min(64 * 1024, data.length - offset);
            if (length <= 0) {
                sftp.close(handle, (closeErr) => {
                    if (closeErr)
                        reject(closeErr);
                    else
                        resolve();
                });
                return;
            }
            sftp.write(handle, data, offset, length, offset, (writeErr) => {
                if (writeErr) {
                    closeQuiet(sftp, handle).finally(() => {
                        unlinkQuiet(sftp, remotePath).finally(() => reject(writeErr));
                    });
                    return;
                }
                offset += length;
                writeNext();
            });
        };
        writeNext();
    });
});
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
export const writeFileRemote = async (serverId, remotePath, content, exclusive = false) => {
    const server = await findServerById(serverId);
    if (!server.sshKeyId || !server.sshKey?.privateKey) {
        throw new Error("This server has no usable SSH private key. Reconnect it from Settings → Servers before deploying.");
    }
    return new Promise((resolve, reject) => {
        const conn = new Client();
        let settled = false;
        let tmpCreated = false;
        const tmp = `${remotePath}.${randomUUID()}.tmp`;
        const finish = (sftp, error) => {
            if (settled)
                return;
            const done = () => {
                if (settled)
                    return;
                settled = true;
                conn.end();
                if (error)
                    reject(error);
                else
                    resolve();
            };
            if (sftp && tmpCreated) {
                sftp.unlink(tmp, () => done());
                return;
            }
            done();
        };
        const fail = (sftp, message, originalError) => finish(sftp, new WriteFileRemoteError(message, { remotePath, serverId, originalError }));
        conn
            .once("ready", () => {
            conn.sftp((err, sftp) => {
                if (err) {
                    finish(undefined, new WriteFileRemoteError(`SFTP session failed: ${err.message}`, {
                        remotePath,
                        serverId,
                        originalError: err,
                    }));
                    return;
                }
                const dir = remotePath.substring(0, remotePath.lastIndexOf("/"));
                if (!dir) {
                    fail(sftp, `Invalid remote path ${remotePath}`, new Error("INVALID_REMOTE_PATH"));
                    return;
                }
                sftp.mkdir(dir, (mkdirError) => {
                    const mkdirErr = mkdirError;
                    // Code 4 (EEXIST) is the only acceptable failure: the
                    // directory is normally already there. Everything else
                    // means the write cannot be trusted.
                    if (mkdirErr && mkdirErr.code !== undefined && Number(mkdirErr.code) !== 4) {
                        fail(sftp, `Failed to prepare remote directory ${dir}: ${mkdirErr.message}`, mkdirErr);
                        return;
                    }
                    const capabilities = remoteWriteCapabilities(sftpExtensions(sftp));
                    const publishExclusive = () => {
                        if (capabilities.hardlink && typeof sftp.ext_openssh_hardlink === "function") {
                            try {
                                sftp.ext_openssh_hardlink(tmp, remotePath, (linkError) => {
                                    const linkErr = linkError;
                                    if (linkErr) {
                                        fail(sftp, `Remote file already exists or cannot be linked: ${remotePath}: ${linkErr.message}`, linkErr);
                                        return;
                                    }
                                    tmpCreated = false;
                                    sftp.unlink(tmp, () => finish(sftp));
                                });
                            }
                            catch (linkError) {
                                const error = linkError instanceof Error ? linkError : new Error(String(linkError));
                                // Unsupported extension despite advertisement: fall back safely.
                                unlinkQuiet(sftp, tmp).finally(() => {
                                    tmpCreated = false;
                                    writeExclusiveFinal(sftp, remotePath, content)
                                        .then(() => finish(sftp))
                                        .catch((fallbackError) => fail(sftp, `Exclusive remote write failed for ${remotePath}: ${fallbackError.message}`, fallbackError));
                                });
                                void error;
                            }
                            return;
                        }
                        // No hardlink extension: O_EXCL on the final destination.
                        // Do not keep the temp file around.
                        unlinkQuiet(sftp, tmp).finally(() => {
                            tmpCreated = false;
                            writeExclusiveFinal(sftp, remotePath, content)
                                .then(() => finish(sftp))
                                .catch((fallbackError) => {
                                const normalized = (normalizedErrorCode(fallbackError) === "EEXIST" || Number(fallbackError.code) === 4)
                                    ? new Error("FILE_EXISTS")
                                    : fallbackError;
                                fail(sftp, `Exclusive remote write failed for ${remotePath}: ${fallbackError.message}`, normalized);
                            });
                        });
                    };
                    const publishReplace = () => {
                        const renameSuccess = () => finish(sftp);
                        if (capabilities.posixRename && typeof sftp.ext_openssh_rename === "function") {
                            try {
                                sftp.ext_openssh_rename(tmp, remotePath, (renameError) => {
                                    const renameErr = renameError;
                                    if (renameErr) {
                                        fail(sftp, `Failed to atomically replace remote file ${remotePath}: ${renameErr.message}`, renameErr);
                                        return;
                                    }
                                    tmpCreated = false;
                                    renameSuccess();
                                });
                                return;
                            }
                            catch {
                                // Extension advertised but unusable: try standard rename below.
                            }
                        }
                        sftp.rename(tmp, remotePath, (renameError) => {
                            const renameErr = renameError;
                            if (renameErr) {
                                // Destination is untouched; cleanup temp only.
                                fail(sftp, `Failed to atomically replace remote file ${remotePath}: ${renameErr.message}`, renameErr);
                                return;
                            }
                            tmpCreated = false;
                            renameSuccess();
                        });
                    };
                    const writeTemp = () => {
                        sftp.writeFile(tmp, content, { mode: 0o600, flag: "wx" }, (writeError) => {
                            const writeErr = writeError;
                            if (writeErr) {
                                // Do not remove a file created by another process if the
                                // exclusive open itself failed (EEXIST).
                                if (normalizedErrorCode(writeErr) !== "EEXIST")
                                    tmpCreated = true;
                                fail(sftp, `Failed to write remote file ${remotePath}: ${writeErr.message}`, writeErr);
                                return;
                            }
                            tmpCreated = true;
                            if (exclusive)
                                publishExclusive();
                            else
                                publishReplace();
                        });
                    };
                    writeTemp();
                });
            });
        })
            .on("error", (err) => {
            finish(undefined, new WriteFileRemoteError(`SSH connection error: ${err.message}`, {
                remotePath,
                serverId,
                originalError: err,
            }));
        })
            .on("close", () => {
            if (!settled) {
                finish(undefined, new WriteFileRemoteError("SSH connection closed before the write completed", {
                    remotePath,
                    serverId,
                    originalError: new Error("SSH_CONNECTION_CLOSED"),
                }));
            }
        })
            .connect({
            host: server.ipAddress,
            port: server.port,
            username: server.username,
            privateKey: server.sshKey?.privateKey,
            timeout: 99999,
        });
    });
};
const normalizedErrorCode = (error) => {
    const code = error.code;
    if (typeof code === "string")
        return code;
    // SSH_FX_FILE_ALREADY_EXISTS = 11, SFTP v3 status.
    if (typeof code === "number" && code === 11)
        return "EEXIST";
    return undefined;
};
export const sleep = (ms) => {
    return new Promise((resolve) => setTimeout(resolve, ms));
};
