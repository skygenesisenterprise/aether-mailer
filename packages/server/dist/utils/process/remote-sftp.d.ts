/**
 * OpenSSH SFTP extension detection for durable remote publication.
 * Kept dependency-free so it can be unit tested without an SSH connection.
 */
export interface RemoteWriteCapabilities {
    posixRename: boolean;
    hardlink: boolean;
}
export declare const remoteWriteCapabilities: (extensions: Record<string, string> | undefined) => RemoteWriteCapabilities;
