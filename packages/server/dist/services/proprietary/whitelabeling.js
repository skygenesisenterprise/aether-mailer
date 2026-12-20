import { IS_CLOUD } from "../../constants/index.js";
import { getWebServerSettings } from "../../services/web-server-settings.js";
/**
 * Public whitelabeling config for unauthenticated contexts (login page, SSR
 * document shell). No active organization/session is available here.
 *
 * Whitelabeling is a self-hosted-only feature; Aether Mailer Cloud has a fixed brand
 * and therefore returns null.
 */
export const getPublicWhitelabelingConfig = async () => {
    if (IS_CLOUD) {
        return null;
    }
    const settings = await getWebServerSettings();
    const config = settings?.whitelabelingConfig;
    if (!config)
        return null;
    return {
        appName: config.appName,
        appDescription: config.appDescription,
        logoUrl: config.logoUrl,
        loginLogoUrl: config.loginLogoUrl,
        faviconUrl: config.faviconUrl,
        customCss: config.customCss,
        ogImageUrl: config.ogImageUrl,
        errorPageTitle: config.errorPageTitle,
        errorPageDescription: config.errorPageDescription,
        footerText: config.footerText,
    };
};
