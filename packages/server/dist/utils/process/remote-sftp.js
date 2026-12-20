export const remoteWriteCapabilities = (extensions) => ({
    posixRename: extensions?.["posix-rename@openssh.com"] === "1",
    hardlink: extensions?.["hardlink@openssh.com"] === "1",
});
