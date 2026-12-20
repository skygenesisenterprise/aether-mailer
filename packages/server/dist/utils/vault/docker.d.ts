import type { dockerVaultConfigSchema } from "../../db/schema/index.js";
import type { z } from "zod";
import type { VaultClient } from "./types.js";
type DockerConfig = z.infer<typeof dockerVaultConfigSchema>;
/**
 * Reads Docker/Swarm secrets (or any directory of secret files, such as a
 * bind-mounted folder of Docker configs) reachable by the Aether Mailer agent. The
 * Docker socket is used to discover the Swarm secrets and configs of the
 * cluster; their values come from the mounted files, since Docker never exposes
 * them through its API.
 */
export declare const dockerClient: VaultClient<DockerConfig>;
export {};
