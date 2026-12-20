import type { OnionIdentityFiles } from "./address.js";
import { type OnionServicePaths } from "./config.js";
export declare const assertDockerNetworkName: (network: string) => string;
/**
 * Sources to bind into the Tor container. They are the paths of the daemon's
 * filesystem, not the ones Aether Mailer sees: the two only match when the
 * configuration tree is mounted at the same path (see `toDockerHostPath`).
 */
export interface OnionServiceBindSources {
    /** Directory holding the Tor data directory, including the v3 identity. */
    dataDir: string;
    /** Generated `torrc`. */
    torrcPath: string;
}
/**
 * Create the protected storage and write the generated `torrc` plus, on first
 * provisioning, the v3 identity Tor will pick up instead of minting its own.
 */
export declare const getProvisionOnionServiceCommand: ({ paths, torrc, files, }: {
    paths: OnionServicePaths;
    torrc: string;
    files?: OnionIdentityFiles;
}) => string;
export declare const getStartOnionServiceCommand: ({ paths, bindSources, image, network, onionServiceId, composeId, }: {
    paths: OnionServicePaths;
    bindSources: OnionServiceBindSources;
    image: string;
    network: string;
    onionServiceId: string;
    composeId: string;
}) => string;
/** Stopping an already stopped (or absent) runtime is a no-op, not a failure. */
export declare const getStopOnionServiceCommand: (paths: OnionServicePaths) => string;
export declare const getRestartOnionServiceCommand: (paths: OnionServicePaths) => string;
export declare const getRemoveOnionContainerCommand: (paths: OnionServicePaths) => string;
export declare const getInspectOnionServiceStatusCommand: (paths: OnionServicePaths) => string;
/** Verify that the Docker network the Tor container will join exists. */
export declare const getInspectOnionNetworkCommand: (network: string) => string;
/** Read the address Tor published, for verification and reconciliation. */
export declare const getReadOnionHostnameCommand: (paths: OnionServicePaths) => string;
/**
 * Remove the managed runtime and the generated configuration. Identity data is
 * only removed when the caller asked for it, so an accidental delete keeps the
 * address recoverable.
 */
export declare const getRemoveOnionStorageCommand: (paths: OnionServicePaths, { deleteIdentity }: {
    deleteIdentity: boolean;
}) => string;
/** Validate the runtime inputs of an Onion Service without touching the host. */
export declare const assertOnionRuntimeInputs: ({ serviceName, targetPort, virtualPort, image, network, }: {
    serviceName: string;
    targetPort: number;
    virtualPort: number;
    image: string;
    network: string;
}) => void;
