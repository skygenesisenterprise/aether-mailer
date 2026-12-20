import type { BetterAuthPlugin } from "better-auth";
/** Path the social source redirects back to, relative to the auth base URL. */
export declare const SOCIAL_SSO_CALLBACK_PATH = "/sign-in/social-sso/callback";
/**
 * Social (OAuth 2.0) sign-in.
 *
 * GitHub exposes neither OIDC nor SAML, so it cannot go through the SSO plugin.
 * This adds `/sign-in/social-sso` (redirect to the source) and
 * `/sign-in/social-sso/callback` (exchange the code, provision the user, open a
 * session). The source is the authority, exactly like the directory flow.
 */
export declare const socialSso: () => BetterAuthPlugin;
