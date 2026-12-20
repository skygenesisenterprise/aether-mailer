import { type RegistryCapabilityMatrix, type RegistryCredentials, type RegistryHealth, type RegistryIdentity, type RegistryManifest, type RegistryProviderType, type RegistryRepository, type RegistryTag } from "./types.js";
export interface RegistryAdapterInput {
    providerType: RegistryProviderType;
    /** Endpoint as configured, with or without a scheme. */
    endpoint: string;
    credentials?: RegistryCredentials | null;
}
/**
 * The contract every registry is served through. Operations the endpoint cannot
 * perform are simply not implemented (see the capability matrix), so the caller
 * never has to know which provider it is talking to.
 */
export interface ContainerRegistryAdapter {
    testConnection(): Promise<RegistryConnectionResult>;
    getIdentity(): Promise<RegistryIdentity>;
    getCapabilities(): Promise<RegistryCapabilityMatrix>;
    health(): Promise<RegistryHealth>;
    listRepositories(): Promise<RegistryRepository[]>;
    getRepository(name: string): Promise<RegistryRepository | null>;
    listTags(repository: string): Promise<RegistryTag[]>;
    getManifest(repository: string, reference: string): Promise<RegistryManifest>;
    getDigest(repository: string, reference: string): Promise<string>;
    deleteImage(repository: string, digest: string): Promise<void>;
}
export interface RegistryConnectionResult {
    connected: boolean;
    authenticated: boolean;
    message: string;
    identity: RegistryIdentity | null;
    latencyMs: number | null;
    /** HTTP status of the probe, `null` when the endpoint could not be reached. */
    httpStatus: number | null;
}
/** Endpoints are https by default; a scheme must be given to use plain http. */
export declare const normalizeRegistryEndpoint: (endpoint: string) => string;
export declare const createOciRegistryAdapter: (input: RegistryAdapterInput) => ContainerRegistryAdapter;
