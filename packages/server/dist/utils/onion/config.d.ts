/**
 * Layout of a managed Onion Service on disk and inside its Tor container.
 *
 * Everything a managed Onion Service owns lives in one directory inside the
 * instance configuration tree (`paths().ONION_PATH`), which is the volume that
 * already holds the Traefik configuration and the certificates:
 *
 * ```text
 * <ONION_PATH>/<onionServiceId>/
 * ├── torrc                 # generated, handed to Tor inside the container
 * └── data/                 # bind mounted on /var/lib/tor
 *     └── hidden_service/   # v3 identity: hs_ed25519_*_key + hostname
 * ```
 *
 * The torrc mount is writable: the Tor image runs Tor as an unprivileged user
 * and chowns its configuration directory on every start.
 *
 * The private key never leaves that directory: the database stores the path and
 * the public address only.
 */
export declare const TOR_CONTAINER_DATA_PATH = "/var/lib/tor";
export declare const TOR_CONTAINER_CONFIG_PATH = "/etc/tor/torrc";
export declare const TOR_HIDDEN_SERVICE_DIR_NAME = "hidden_service";
export declare const ONION_CONTAINER_PREFIX = "aether-mailer-onion-";
/**
 * Conservative Docker image reference check. The image name ends up in a
 * generated `docker run` command, so anything that could break out of it is
 * refused instead of escaped silently.
 */
export declare const DOCKER_IMAGE_REFERENCE_REGEX: RegExp;
export interface OnionServicePaths {
    /** Directory owning the whole managed state of one onion service. */
    root: string;
    /** Bind mounted on the container's Tor data directory. */
    dataDir: string;
    /** Directory holding the v3 identity, inside `HiddenServiceDir`. */
    hiddenServiceDir: string;
    /** Generated `torrc`, bind mounted on `/etc/tor/torrc`. */
    torrcPath: string;
    hostnamePath: string;
    secretKeyPath: string;
    publicKeyPath: string;
    /** Name of the managed Tor container. */
    containerName: string;
    containerDataDir: string;
    containerHiddenServiceDir: string;
    containerConfigPath: string;
}
/** Docker only accepts `[a-zA-Z0-9][a-zA-Z0-9_.-]*` as a container name. */
export declare const toContainerSafeName: (value: string) => string;
export declare const getOnionServicePaths: (onionServiceId: string, isServer?: boolean) => OnionServicePaths;
export declare const assertOnionServiceName: (serviceName: string) => string;
export declare const assertOnionPort: (port: number, label?: string) => number;
export declare const assertDockerImageReference: (image: string) => string;
/**
 * Errors surface in the API and the dashboard, and end up in the audit trail.
 * Docker stderr is useful, but a raw Tor startup log can quote key paths, so it
 * is reduced to a single bounded line.
 */
export declare const sanitizeOnionError: (error: unknown, fallback?: string) => string;
export declare const renderTorrc: ({ hiddenServiceDir, serviceName, targetPort, virtualPort, }: {
    hiddenServiceDir: string;
    serviceName: string;
    targetPort: number;
    virtualPort: number;
}) => string;
/** Map a Docker container state to the Onion Service lifecycle status. */
export declare const onionStatusFromDockerState: (state: string | null | undefined) => "running" | "stopped" | "idle";
