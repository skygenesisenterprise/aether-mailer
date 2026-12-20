/**
 * Map a path Aether Mailer holds inside its own container onto the path the Docker
 * daemon resolves it to on the host.
 *
 * A bind source is resolved by the daemon, not by the process that builds the
 * command, so both agree only when the configuration tree is mounted at the same
 * absolute path — what the regular install does. An instance that keeps its
 * configuration in a Docker volume (the development stack) would otherwise hand
 * the daemon a path that does not exist on the host, and Docker answers by
 * creating an empty directory there: the container starts with an empty mount
 * instead of failing.
 */
export declare const mapPathToHostTree: (containerPath: string, basePath: string, hostBasePath: string) => string;
/**
 * Path to give the daemon as a bind source for something Aether Mailer wrote inside
 * its own container. Paths outside the configuration tree are returned as they
 * are.
 */
export declare const toDockerHostPath: (containerPath: string, serverId?: string | null) => Promise<string>;
