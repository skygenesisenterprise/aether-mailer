/**
 * Structural validation for Traefik dynamic configuration before it reaches
 * the file provider. A successful filesystem write is not a successful apply:
 * Traefik silently ignores invalid dynamic files, which used to leave the
 * control plane believing a route was active when it was not.
 *
 * This validator is deliberately limited to problems that are *always* wrong.
 * In particular it does not resolve service, middleware, entrypoint or cert
 * resolver references: the file provider loads many files from one directory
 * and a reference may be satisfied by another file, by a provider suffix
 * (`@file`, `@docker`) or by admin-managed static configuration. Those semantic
 * checks belong to `validateTraefikRoutingConfig`, which has the static config
 * available. Keeping this pass structural lets administrators keep custom
 * configurations while still rejecting malformed YAML that would break the
 * watcher.
 */
import { parse } from "yaml";
const HTTP_SERVICE_KINDS = [
    "loadBalancer",
    "weighted",
    "mirroring",
    "failover",
];
const MIDDLEWARE_KINDS = [
    "addPrefix",
    "basicAuth",
    "buffering",
    "chain",
    "circuitBreaker",
    "compress",
    "contentType",
    "digestAuth",
    "errors",
    "forwardAuth",
    "headers",
    "ipWhiteList",
    "inFlightReq",
    "passTLSClientCert",
    "plugin",
    "rateLimit",
    "redirectRegex",
    "redirectScheme",
    "replacePath",
    "replacePathRegex",
    "retry",
    "stripPrefix",
    "stripPrefixRegex",
];
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
export const formatConfigIssues = (errors) => errors.map((error) => `${error.code}: ${error.message}`).join("; ");
export function validateTraefikConfig(input, _options = {}) {
    const errors = [];
    const add = (code, message, path) => errors.push({ code, message, path });
    if (!isRecord(input)) {
        return {
            ok: false,
            errors: [
                {
                    code: "TRAEFIK_CONFIG_INVALID",
                    message: "Configuration must be a mapping",
                },
            ],
        };
    }
    const config = input;
    const http = isRecord(config.http) ? config.http : undefined;
    // The file provider loads many files from one directory, so entries are
    // intentionally treated as opaque records rather than the narrow TS types.
    const routers = isRecord(http?.routers) ? http.routers : {};
    const services = isRecord(http?.services) ? http.services : {};
    const middlewares = isRecord(http?.middlewares) ? http.middlewares : {};
    for (const [name, rawRouter] of Object.entries(routers)) {
        if (!name)
            add("ROUTER_INVALID", "Router name must not be empty", "http.routers");
        if (!isRecord(rawRouter)) {
            add("ROUTER_INVALID", `Router ${name} must be a mapping`, `http.routers.${name}`);
            continue;
        }
        const router = rawRouter;
        if (typeof router.rule !== "string" || !router.rule.trim())
            add("ROUTER_RULE_MISSING", `Router ${name} has no rule`, `http.routers.${name}.rule`);
        if (typeof router.service !== "string" || !router.service.trim())
            add("ROUTER_SERVICE_MISSING", `Router ${name} has no service`, `http.routers.${name}.service`);
        if (router.entryPoints !== undefined) {
            if (!Array.isArray(router.entryPoints) ||
                router.entryPoints.some((ep) => typeof ep !== "string" || !ep.trim()))
                add("ROUTER_ENTRYPOINT_INVALID", `Router ${name} has invalid entryPoints`, `http.routers.${name}.entryPoints`);
        }
        if (router.middlewares !== undefined) {
            if (!Array.isArray(router.middlewares) ||
                router.middlewares.some((middleware) => typeof middleware !== "string" || !middleware.trim()))
                add("ROUTER_MIDDLEWARE_INVALID", `Router ${name} has invalid middlewares`, `http.routers.${name}.middlewares`);
        }
        const tls = isRecord(router.tls) ? router.tls : undefined;
        if (tls?.certResolver !== undefined && typeof tls.certResolver !== "string")
            add("TLS_CERT_RESOLVER_INVALID", `Router ${name} has an invalid certificate resolver`, `http.routers.${name}.tls.certResolver`);
        if (tls?.domains !== undefined) {
            if (!Array.isArray(tls.domains))
                add("TLS_DOMAINS_INVALID", `Router ${name} has invalid TLS domains`, `http.routers.${name}.tls.domains`);
            else
                for (const domain of tls.domains)
                    if (!isRecord(domain) || typeof domain.main !== "string" || !domain.main.trim())
                        add("TLS_DOMAINS_INVALID", `Router ${name} has a TLS domain without main`, `http.routers.${name}.tls.domains`);
        }
    }
    for (const [name, rawService] of Object.entries(services)) {
        if (!name)
            add("SERVICE_INVALID", "Service name must not be empty", "http.services");
        if (!isRecord(rawService)) {
            add("SERVICE_INVALID", `Service ${name} must be a mapping`, `http.services.${name}`);
            continue;
        }
        const service = rawService;
        const kinds = HTTP_SERVICE_KINDS.filter((kind) => isRecord(service[kind]));
        if (kinds.length === 0) {
            add("SERVICE_KIND_MISSING", `Service ${name} has no supported kind`, `http.services.${name}`);
            continue;
        }
        if (kinds.length > 1)
            add("SERVICE_KIND_AMBIGUOUS", `Service ${name} declares more than one kind`, `http.services.${name}`);
        const loadBalancer = isRecord(service.loadBalancer)
            ? service.loadBalancer
            : undefined;
        if (loadBalancer) {
            if (!Array.isArray(loadBalancer.servers) || loadBalancer.servers.length === 0)
                add("SERVICE_SERVERS_MISSING", `Service ${name} has no load balancer servers`, `http.services.${name}.loadBalancer.servers`);
            else
                for (const server of loadBalancer.servers) {
                    if (!isRecord(server) || typeof server.url !== "string" || !server.url.trim())
                        add("SERVICE_SERVER_INVALID", `Service ${name} has an invalid server URL`, `http.services.${name}.loadBalancer.servers`);
                    else if (/^https?:\/\//.test(server.url)) {
                        try {
                            const url = new URL(server.url);
                            if (!url.hostname)
                                throw new Error("missing hostname");
                        }
                        catch {
                            add("SERVICE_SERVER_INVALID", `Service ${name} has a malformed server URL`, `http.services.${name}.loadBalancer.servers`);
                        }
                    }
                }
        }
        const weighted = isRecord(service.weighted) ? service.weighted : undefined;
        if (weighted) {
            if (!Array.isArray(weighted.services) || weighted.services.length === 0)
                add("SERVICE_WEIGHTED_EMPTY", `Service ${name} has no weighted targets`, `http.services.${name}.weighted.services`);
            else
                for (const target of weighted.services)
                    if (!isRecord(target) ||
                        typeof target.name !== "string" ||
                        !target.name.trim() ||
                        (typeof target.weight !== "number" && typeof target.weight !== "string"))
                        add("SERVICE_WEIGHTED_INVALID", `Service ${name} has an invalid weighted target`, `http.services.${name}.weighted.services`);
        }
        for (const kind of ["failover", "mirroring"]) {
            const target = service[kind];
            if (!isRecord(target))
                continue;
            if (typeof target.service !== "string" || !target.service.trim())
                add("SERVICE_TARGET_MISSING", `Service ${name} has no ${kind} target`, `http.services.${name}.${kind}.service`);
        }
    }
    for (const [name, rawMiddleware] of Object.entries(middlewares)) {
        if (!name)
            add("MIDDLEWARE_INVALID", "Middleware name must not be empty", "http.middlewares");
        if (!isRecord(rawMiddleware)) {
            add("MIDDLEWARE_INVALID", `Middleware ${name} must be a mapping`, `http.middlewares.${name}`);
            continue;
        }
        const middleware = rawMiddleware;
        const kinds = MIDDLEWARE_KINDS.filter((kind) => kind in middleware);
        if (kinds.length === 0)
            add("MIDDLEWARE_KIND_MISSING", `Middleware ${name} has no supported kind`, `http.middlewares.${name}`);
        if (kinds.length > 1)
            add("MIDDLEWARE_KIND_AMBIGUOUS", `Middleware ${name} declares more than one kind`, `http.middlewares.${name}`);
        const chain = middleware.chain;
        if (isRecord(chain)) {
            const children = chain.middlewares;
            if (!Array.isArray(children) ||
                children.some((child) => typeof child !== "string" || !child.trim()))
                add("CHAIN_INVALID", `Middleware ${name} has invalid chain middlewares`, `http.middlewares.${name}.chain.middlewares`);
        }
        const ipWhiteList = middleware.ipWhiteList;
        if (isRecord(ipWhiteList) && Array.isArray(ipWhiteList.sourceRange))
            for (const range of ipWhiteList.sourceRange)
                if (typeof range !== "string" || !range.trim())
                    add("IP_RANGE_INVALID", `Middleware ${name} has an invalid source range`, `http.middlewares.${name}.ipWhiteList.sourceRange`);
    }
    const tls = isRecord(config.tls) ? config.tls : undefined;
    if (tls?.certificates !== undefined) {
        if (!Array.isArray(tls.certificates))
            add("TLS_CERTIFICATES_INVALID", "TLS certificates must be a list", "tls.certificates");
        else
            for (const certificate of tls.certificates) {
                if (!isRecord(certificate))
                    add("TLS_CERTIFICATE_INVALID", "TLS certificate entry must be a mapping", "tls.certificates");
                else if (typeof certificate.certFile !== "string" ||
                    !certificate.certFile.trim() ||
                    typeof certificate.keyFile !== "string" ||
                    !certificate.keyFile.trim())
                    add("TLS_CERTIFICATE_INVALID", "TLS certificate entry needs certFile and keyFile", "tls.certificates");
            }
    }
    if (isRecord(tls?.options))
        for (const [name, rawOptions] of Object.entries(tls.options)) {
            if (!isRecord(rawOptions))
                continue;
            if (rawOptions.minVersion !== undefined &&
                !["TLSv1.2", "TLSv1.3"].includes(String(rawOptions.minVersion)))
                add("TLS_VERSION_INVALID", `TLS options ${name} has unsupported minVersion`, `tls.options.${name}.minVersion`);
        }
    return { ok: errors.length === 0, errors, config };
}
export function parseAndValidateTraefikYaml(content, options = {}) {
    let parsed;
    try {
        parsed = parse(content);
    }
    catch (error) {
        return {
            ok: false,
            errors: [
                {
                    code: "YAML_PARSE_ERROR",
                    message: error instanceof Error ? error.message : "Invalid YAML",
                },
            ],
        };
    }
    return validateTraefikConfig(parsed, options);
}
export function assertValidTraefikConfig(input, options = {}) {
    const result = validateTraefikConfig(input, options);
    if (!result.ok)
        throw new Error(formatConfigIssues(result.errors));
    return result.config;
}
