/**
 * Terminal markers consumed by the Setup Server drawer (see setup-server.tsx).
 * The drawer keeps listening until one of these is emitted because the
 * provisioning subscription stays open for the duration of the run.
 */
export declare const SERVER_SETUP_SUCCESS_MARKER = "Deployment completed successfully!";
export declare const SERVER_SETUP_FAILURE_MARKER = "Deployment failed!";
export declare const slugify: (text: string | undefined) => string;
export declare const serverSetup: (serverId: string, onData?: (data: any) => void) => Promise<void>;
export declare const reportDockerVersion: () => string;
export declare const defaultCommand: (isBuildServer?: boolean) => string;
export declare const setupSwarm: () => string;
export declare const installRClone: () => string;
export declare const createTraefikInstance: () => string;
