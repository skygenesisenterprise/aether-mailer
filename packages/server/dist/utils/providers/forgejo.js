import { createForgeCompatibleAdapter } from "./forge-compatible.js";
/**
 * Forgejo — Gitea-compatible API, own provider type.
 *
 * Uses the shared Gitea primitives but is never assumed to be identical: if
 * Forgejo diverges, only this adapter changes.
 */
export const forgejoGitProviderAdapter = createForgeCompatibleAdapter({
    providerType: "forgejo",
    // No SaaS mode: the operator always supplies the instance URL.
    defaultUrl: "",
    label: "Forgejo",
});
