/**
 * Forgejo — Gitea-compatible API, own provider type.
 *
 * Uses the shared Gitea primitives but is never assumed to be identical: if
 * Forgejo diverges, only this adapter changes.
 */
export declare const forgejoGitProviderAdapter: import("./types.js").GitProviderAdapter<import("./types.js").GitForgeConnectionConfig>;
