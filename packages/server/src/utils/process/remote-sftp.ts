/**
 * OpenSSH SFTP extension detection for durable remote publication.
 * Kept dependency-free so it can be unit tested without an SSH connection.
 */
export interface RemoteWriteCapabilities {
	posixRename: boolean;
	hardlink: boolean;
}

export const remoteWriteCapabilities = (
	extensions: Record<string, string> | undefined,
): RemoteWriteCapabilities => ({
	posixRename: extensions?.["posix-rename@openssh.com"] === "1",
	hardlink: extensions?.["hardlink@openssh.com"] === "1",
});
