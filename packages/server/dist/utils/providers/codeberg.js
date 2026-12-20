import { createForgeCompatibleAdapter } from "./forge-compatible.js";
/**
 * Codeberg — Forgejo host with its own defaults.
 *
 * Codeberg has no self-managed variant of its own, so the connection only needs
 * a token; the endpoint defaults to codeberg.org and stays editable so a mirror
 * running Forgejo can be reached with the same provider type.
 */
export const codebergGitProviderAdapter = createForgeCompatibleAdapter({
    providerType: "codeberg",
    defaultUrl: "https://codeberg.org",
    label: "Codeberg",
});
