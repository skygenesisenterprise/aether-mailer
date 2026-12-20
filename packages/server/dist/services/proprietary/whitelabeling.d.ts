export interface PublicWhitelabelingConfig {
    appName: string | null;
    appDescription: string | null;
    logoUrl: string | null;
    loginLogoUrl: string | null;
    faviconUrl: string | null;
    customCss: string | null;
    ogImageUrl: string | null;
    errorPageTitle: string | null;
    errorPageDescription: string | null;
    footerText: string | null;
}
/**
 * Public whitelabeling config for unauthenticated contexts (login page, SSR
 * document shell). No active organization/session is available here.
 *
 * Whitelabeling is a self-hosted-only feature; Aether Mailer Cloud has a fixed brand
 * and therefore returns null.
 */
export declare const getPublicWhitelabelingConfig: () => Promise<PublicWhitelabelingConfig | null>;
