/**
 * Codeberg — Forgejo host with its own defaults.
 *
 * Codeberg has no self-managed variant of its own, so the connection only needs
 * a token; the endpoint defaults to codeberg.org and stays editable so a mirror
 * running Forgejo can be reached with the same provider type.
 */
export declare const codebergGitProviderAdapter: import("./types.js").GitProviderAdapter<import("./types.js").GitForgeConnectionConfig>;
