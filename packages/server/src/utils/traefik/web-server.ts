import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { paths } from "@aether-mailer/server/constants";
import type { webServerSettings } from "@aether-mailer/server/db/schema/web-server-settings";

import { hostRule, routerTls } from "../tls/strategy";
import { applyTraefikConfig, loadOrCreateConfig } from "./application";
import type { FileConfig } from "./file-types";
import { withTraefikLock } from "./lock";

export const updateServerTraefik = async (
	settings: typeof webServerSettings.$inferSelect | null,
	newHost: string | null,
) => {
	await withTraefikLock({ resource: "file:aether-mailer" }, async () => {
		if (!newHost) return;
		const config = dashboardConfig(settings, newHost);
		await applyTraefikConfig(config, "aether-mailer", { requireRuntime: true });
	});
};

export const dashboardConfig = (
	settings: typeof webServerSettings.$inferSelect | null,
	newHost: string,
) => {
	const { https } = settings || {};
	const appName = "aether-mailer";
	const config: FileConfig = loadOrCreateConfig(appName);

	config.http = config.http || { routers: {}, services: {} };
	config.http.routers = config.http.routers || {};
	config.http.services = config.http.services || {};

	const routers = config.http.routers;
	const service = "aether-mailer-service-app";
	const rule = hostRule(newHost);
	const http = routers["aether-mailer-router-app"];
	const redirect = (name: string) => /^redirect-to-https(@file)?$/.test(name);
	const middlewares = (http?.middlewares ?? []).filter(
		(name, index, list) =>
			!redirect(name) || (https && index === list.findIndex(redirect)),
	);
	if (https && !middlewares.some(redirect))
		middlewares.push("redirect-to-https");
	routers["aether-mailer-router-app"] = {
		...http,
		service,
		rule,
		middlewares,
		entryPoints: ["web"],
	};
	delete routers["aether-mailer-router-app"].tls;
	// Compose aliases the client as aether-mailer; Swarm uses the service name.
	config.http.services[service] ??= {
		loadBalancer: {
			servers: [{ url: "http://aether-mailer:3000" }],
			passHostHeader: true,
		},
	};

	if (https) {
		const secure = routers["aether-mailer-router-app-secure"];
		const tls = { ...secure?.tls };
		delete tls.certResolver;
		routers["aether-mailer-router-app-secure"] = {
			...secure,
			rule,
			service,
			entryPoints: ["websecure"],
			tls: { ...tls, ...routerTls({ ...settings, host: newHost }) },
		};
	} else {
		delete routers["aether-mailer-router-app-secure"];
	}
	return config;
};

export const updateLetsEncryptEmail = async (newEmail: string | null) => {
	const { reconcileAcmeEmail } = await import("../../services/acme-reconcile");
	await reconcileAcmeEmail(newEmail);
};

export const readMainConfig = () => {
	const { MAIN_TRAEFIK_PATH } = paths();
	const configPath = join(MAIN_TRAEFIK_PATH, "traefik.yml");
	if (existsSync(configPath)) {
		const yamlStr = readFileSync(configPath, "utf8");
		return yamlStr;
	}
	return null;
};

export const writeMainConfig = (traefikConfig: string) => {
	const { MAIN_TRAEFIK_PATH } = paths();
	const configPath = join(MAIN_TRAEFIK_PATH, "traefik.yml");
	const tmp = `${configPath}.${randomUUID()}.tmp`;
	try {
		writeFileSync(tmp, traefikConfig, {
			encoding: "utf8",
			mode: 0o600,
			flag: "wx",
		});
		renameSync(tmp, configPath);
	} catch (e) {
		try {
			if (existsSync(tmp)) require("node:fs").rmSync(tmp, { force: true });
		} catch {}
		throw e;
	}
};
