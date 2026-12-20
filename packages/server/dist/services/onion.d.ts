import { type apiCreateOnionService, type apiDeleteOnionService, type apiUpdateOnionService, onionServices } from "../db/schema/index.js";
import type { z } from "zod";
/**
 * Lifecycle of a managed Tor Onion Service.
 *
 * The service owns one Tor container per Onion Service, attached to the network
 * of the Compose project it publishes, and it never asks the Tor container for
 * anything but Tor: no Docker socket, no host access. Provisioning is split so
 * each step fails on its own — creating an Onion Service only writes the
 * protected configuration and the identity (so the address exists immediately),
 * while starting it launches the runtime. The Tor container therefore runs with
 * exactly the rights of a normal Compose service, and the target service is
 * never published on a host port.
 *
 * Managed Onion Services stay opt-in on hosted Cloud: `IS_CLOUD` refuses them
 * unless the operator deliberately sets `AETHER_MAILER_ALLOW_CLOUD_ONION_SERVICES`.
 */
export type OnionService = typeof onionServices.$inferSelect;
export type OnionServiceWithCompose = Awaited<ReturnType<typeof findOnionServiceById>>;
export type OnionCompose = OnionServiceWithCompose["compose"];
/**
 * Managed Onion Services are a self-hosted capability. Hosted Cloud tenants
 * need a separate security, abuse-prevention and operational review, so the
 * feature fails closed there instead of shipping by default.
 */
export declare const assertManagedOnionServicesEnabled: () => void;
/**
 * Service names of a Compose project. Raw projects keep their file in the
 * database; every other source is read from disk (or over SSH) because Aether Mailer
 * never parses the file it deployed from memory.
 */
export declare const listComposeServiceNames: (compose: OnionCompose) => Promise<string[]>;
/**
 * Pick the network the Tor container joins. The target service's own network is
 * preferred over the Compose default one, and `host`/`none` are refused: the
 * onion address must not turn into host network access.
 */
export declare const pickOnionNetwork: (networks: readonly (string | null | undefined)[]) => string | null;
export declare const findOnionServiceById: (onionServiceId: string) => Promise<{
    compose: {
        appName: string;
        autoDeploy: boolean | null;
        bitbucketBranch: string | null;
        bitbucketId: string | null;
        bitbucketOwner: string | null;
        bitbucketRepository: string | null;
        bitbucketRepositorySlug: string | null;
        branch: string | null;
        command: string;
        composeFile: string;
        composeId: string;
        composePath: string;
        composeStatus: "done" | "error" | "idle" | "running";
        composeType: "docker-compose" | "stack";
        createEnvFile: boolean;
        createdAt: string;
        customGitBranch: string | null;
        customGitSSHKeyId: string | null;
        customGitUrl: string | null;
        description: string | null;
        enableSubmodules: boolean;
        env: string | null;
        environment: {
            environmentId: string;
            project: {
                name: string;
                organizationId: string;
                projectId: string;
            };
            projectId: string;
        };
        environmentId: string;
        giteaBranch: string | null;
        giteaId: string | null;
        giteaOwner: string | null;
        giteaRepository: string | null;
        githubId: string | null;
        gitlabBranch: string | null;
        gitlabId: string | null;
        gitlabOwner: string | null;
        gitlabPathNamespace: string | null;
        gitlabProjectId: number | null;
        gitlabRepository: string | null;
        icon: string | null;
        isolatedDeployment: boolean;
        isolatedDeploymentsVolume: boolean;
        name: string;
        owner: string | null;
        pullImages: boolean;
        randomize: boolean;
        refreshToken: string | null;
        repository: string | null;
        serverId: string | null;
        serviceNetworks: {
            serviceName: string;
            networkIds: string[];
            detachAetherMailerNetwork: boolean;
        }[] | null;
        sourceType: "bitbucket" | "git" | "gitea" | "github" | "gitlab" | "raw";
        suffix: string;
        triggerType: "push" | "tag" | null;
        watchPaths: string[] | null;
    };
    composeId: string;
    createdAt: Date;
    identityPath: string | null;
    lastError: string | null;
    name: string;
    onionAddress: string | null;
    onionServiceId: string;
    serviceName: string;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    targetPort: number;
    updatedAt: Date;
    virtualPort: number;
}>;
export declare const findOnionServicesByComposeId: (composeId: string) => Promise<{
    composeId: string;
    createdAt: Date;
    identityPath: string | null;
    lastError: string | null;
    name: string;
    onionAddress: string | null;
    onionServiceId: string;
    serviceName: string;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    targetPort: number;
    updatedAt: Date;
    virtualPort: number;
}[]>;
export declare const updateOnionService: (onionServiceId: string, onionServiceData: Partial<OnionService>) => Promise<{
    onionServiceId: string;
    name: string;
    composeId: string;
    serviceName: string;
    targetPort: number;
    virtualPort: number;
    onionAddress: string | null;
    identityPath: string | null;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
} | undefined>;
/**
 * Create the protected configuration and a fresh v3 identity, then persist the
 * resource. Nothing is started here: `startOnionService` owns the runtime, so a
 * failed Tor start never loses the address.
 */
export declare const createOnionService: (input: z.infer<typeof apiCreateOnionService>) => Promise<{
    composeId: string;
    createdAt: Date;
    identityPath: string | null;
    lastError: string | null;
    name: string;
    onionAddress: string | null;
    onionServiceId: string;
    serviceName: string;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    targetPort: number;
    updatedAt: Date;
    virtualPort: number;
}>;
/**
 * Update the managed configuration. The identity is never regenerated: the
 * address only changes when the caller deletes the identity on purpose, so an
 * update keeps the same `.onion`.
 */
export declare const updateOnionServiceDefinition: (input: z.infer<typeof apiUpdateOnionService>) => Promise<{
    onionServiceId: string;
    name: string;
    composeId: string;
    serviceName: string;
    targetPort: number;
    virtualPort: number;
    onionAddress: string | null;
    identityPath: string | null;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
} | undefined>;
export declare const startOnionService: (onionServiceId: string) => Promise<{
    onionServiceId: string;
    name: string;
    composeId: string;
    serviceName: string;
    targetPort: number;
    virtualPort: number;
    onionAddress: string | null;
    identityPath: string | null;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
} | undefined>;
export declare const stopOnionService: (onionServiceId: string) => Promise<{
    onionServiceId: string;
    name: string;
    composeId: string;
    serviceName: string;
    targetPort: number;
    virtualPort: number;
    onionAddress: string | null;
    identityPath: string | null;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
} | undefined>;
export declare const restartOnionService: (onionServiceId: string) => Promise<{
    onionServiceId: string;
    name: string;
    composeId: string;
    serviceName: string;
    targetPort: number;
    virtualPort: number;
    onionAddress: string | null;
    identityPath: string | null;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
} | undefined>;
/**
 * Live runtime state, read from Docker. Read-only: the persisted status is only
 * changed by the lifecycle operations, so a query never rewrites the resource.
 */
export declare const getOnionServiceStatus: (onionServiceId: string) => Promise<{
    status: "idle";
    onionAddress: string | null;
    publishedAddress: null;
    containerState: string | null;
} | {
    status: "idle" | "running" | "stopped";
    onionAddress: string | null;
    publishedAddress: string | null;
    containerState: string;
}>;
/**
 * Delete the managed runtime, the generated configuration and the resource.
 * Identity data (the address itself) is only removed when the caller asked for
 * it, so a delete stays recoverable by default.
 */
export declare const removeOnionService: (input: z.infer<typeof apiDeleteOnionService>) => Promise<{
    composeId: string;
    createdAt: Date;
    identityPath: string | null;
    lastError: string | null;
    name: string;
    onionAddress: string | null;
    onionServiceId: string;
    serviceName: string;
    status: "deploying" | "error" | "idle" | "running" | "stopped";
    targetPort: number;
    updatedAt: Date;
    virtualPort: number;
}>;
