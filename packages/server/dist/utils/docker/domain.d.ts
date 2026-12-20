import type { Compose } from "../../services/compose.js";
import type { Domain } from "../../services/domain.js";
import type { ComposeSpecification, DefinitionsService, PropertiesNetworks } from "./types.js";
export declare const cloneCompose: (compose: Compose) => Promise<string>;
export declare const getComposePath: (compose: Compose) => string;
export declare const loadDockerCompose: (compose: Compose) => Promise<ComposeSpecification | null>;
export declare const loadDockerComposeRemote: (compose: Compose) => Promise<ComposeSpecification | null>;
export declare const readComposeFile: (compose: Compose) => Promise<string | null>;
export declare const writeDomainsToCompose: (compose: Compose, domains: Domain[]) => Promise<string>;
/**
 * Rewrite local bind-mount sources to the path the Docker daemon resolves.
 *
 * The daemon resolves bind sources on its own host, not in this container: when
 * the configuration tree is bind-mounted at the same path (regular install)
 * the paths agree and nothing changes, but when it lives in a Docker volume
 * (development stack) the daemon would otherwise receive a path that does not
 * exist on the host and answer by creating an empty directory there — the
 * container then fails to start with a "not a directory" mount error and the
 * deployment flips to error immediately. See `toDockerHostPath`.
 *
 * Only the file written for the deploy is rewritten, never the stored compose
 * source, and remote servers are skipped: their files are written over SSH on
 * the remote itself, so the remote daemon already resolves those paths.
 */
export declare const remapLocalBindMountsToHostPaths: (spec: ComposeSpecification, compose: Compose) => Promise<void>;
export declare const applyComposeFilePatch: (compose: Compose) => Promise<ComposeSpecification | null>;
export declare const addDomainToCompose: (compose: Compose, domains: Domain[]) => Promise<ComposeSpecification | null>;
export declare const applyServiceNetworks: (result: ComposeSpecification, compose: Compose) => Promise<Set<string>>;
export declare const declareUsedNetworksInRoot: (result: ComposeSpecification, injectedNetworkNames: Set<string>) => void;
export declare const writeComposeFile: (compose: Compose, composeSpec: ComposeSpecification) => Promise<void>;
export declare const createDomainLabels: (appName: string, domain: Domain, entrypoint: string) => string[];
export declare const addAetherMailerNetworkToService: (networkService: DefinitionsService["networks"], networkName?: string) => import("./types.js").ListOfStrings | {
    [k: string]: {
        [k: string]: unknown;
        aliases?: import("./types.js").ListOfStrings;
        ipv4_address?: string;
        ipv6_address?: string;
        link_local_ips?: import("./types.js").ListOfStrings;
        mac_address?: string;
        driver_opts?: {
            [k: string]: string | number;
        };
        priority?: number;
    } | null;
};
export declare const removeNetworkFromService: (service: DefinitionsService, networkName: string) => void;
export declare const addAetherMailerNetworkToRoot: (networkRoot: PropertiesNetworks | undefined, networkName?: string) => PropertiesNetworks;
