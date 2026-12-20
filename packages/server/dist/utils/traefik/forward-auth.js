import { routerTls } from "../tls/strategy.js";
import { db } from "../../db/index.js";
import { forwardAuthSettings } from "../../db/schema/index.js";
import { FORWARD_AUTH_PORT, FORWARD_AUTH_SERVICE_NAME, } from "../../setup/forward-auth-setup.js";
import { eq, isNull } from "drizzle-orm";
import { removeTraefikConfig, removeTraefikConfigRemote, writeTraefikConfig, writeTraefikConfigRemote, } from "./application.js";
import { loadMiddlewares, loadRemoteMiddlewares, writeMiddleware, } from "./middleware.js";
const TRAEFIK_SERVICE = "forward-auth-proxy";
export const forwardAuthMiddlewareName = (appName, uniqueConfigKey) => `forward-auth-${appName}-${uniqueConfigKey}`;
const proxyUrl = () => `http://${FORWARD_AUTH_SERVICE_NAME}:${FORWARD_AUTH_PORT}`;
const loadOrEmptyMiddlewares = async (serverId) => {
    try {
        return serverId
            ? await loadRemoteMiddlewares(serverId)
            : loadMiddlewares();
    }
    catch {
        return { http: { middlewares: {} } };
    }
};
const persistMiddlewares = async (config, serverId) => {
    if (serverId) {
        await writeTraefikConfigRemote(config, "middlewares", serverId);
    }
    else {
        await writeMiddleware(config);
    }
};
const loadAuthGateDomain = async (serverId) => {
    return db.query.forwardAuthSettings.findFirst({
        where: serverId
            ? eq(forwardAuthSettings.serverId, serverId)
            : isNull(forwardAuthSettings.serverId),
        columns: { authDomain: true, https: true },
    });
};
export const createForwardAuthMiddleware = async (app, domain) => {
    if (!domain.forwardAuthEnabled) {
        return;
    }
    const authGate = await loadAuthGateDomain(app.serverId ?? null);
    if (!authGate) {
        return;
    }
    const authDomain = authGate.authDomain;
    const authDomainHttps = authGate.https;
    const { appName, serverId } = app;
    const config = await loadOrEmptyMiddlewares(serverId);
    config.http = config.http || {};
    config.http.middlewares = config.http.middlewares || {};
    const name = forwardAuthMiddlewareName(appName, domain.uniqueConfigKey);
    const scheme = authDomainHttps ? "https" : "http";
    config.http.middlewares[name] = {
        forwardAuth: {
            address: `${scheme}://${authDomain}/oauth2/auth`,
            trustForwardHeader: true,
            authResponseHeaders: [
                "X-Auth-Request-User",
                "X-Auth-Request-Email",
                "X-Auth-Request-Preferred-Username",
                "Authorization",
            ],
        },
    };
    config.http.middlewares[`${name}-errors`] = {
        errors: {
            status: ["401-403"],
            service: TRAEFIK_SERVICE,
            query: "/oauth2/sign_in?rd={url}",
            statusRewrites: { "401": 302 },
        },
    };
    await persistMiddlewares(config, serverId);
};
export const removeForwardAuthMiddleware = async (app, uniqueConfigKey) => {
    const { appName, serverId } = app;
    let config;
    try {
        config = serverId
            ? await loadRemoteMiddlewares(serverId)
            : loadMiddlewares();
    }
    catch {
        return;
    }
    const name = forwardAuthMiddlewareName(appName, uniqueConfigKey);
    let changed = false;
    for (const key of [name, `${name}-errors`]) {
        if (config.http?.middlewares?.[key]) {
            delete config.http.middlewares[key];
            changed = true;
        }
    }
    if (changed) {
        await persistMiddlewares(config, serverId);
    }
};
export const buildAuthDomainRouter = (cfg) => {
    const entry = cfg.https ? "websecure" : "web";
    const oauthRouter = {
        rule: `Host(\`${cfg.authDomain}\`) && PathPrefix(\`/oauth2/\`)`,
        service: TRAEFIK_SERVICE,
        entryPoints: [entry],
        priority: 1000,
    };
    if (cfg.https) {
        oauthRouter.tls = routerTls({ ...cfg, host: cfg.authDomain });
    }
    return {
        http: {
            routers: { "forward-auth-oauth": oauthRouter },
            services: {
                [TRAEFIK_SERVICE]: {
                    loadBalancer: {
                        servers: [{ url: proxyUrl() }],
                        passHostHeader: true,
                    },
                },
            },
        },
    };
};
export const authDomainConfigName = "forward-auth-domain";
export const manageForwardAuthDomain = async (serverId, cfg) => {
    const config = buildAuthDomainRouter(cfg);
    if (serverId) {
        await writeTraefikConfigRemote(config, authDomainConfigName, serverId);
    }
    else {
        await writeTraefikConfig(config, authDomainConfigName);
    }
};
export const removeForwardAuthDomain = async (serverId) => {
    if (serverId) {
        await removeTraefikConfigRemote(authDomainConfigName, serverId);
    }
    else {
        await removeTraefikConfig(authDomainConfigName);
    }
};
