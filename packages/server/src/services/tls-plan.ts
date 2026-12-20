import { eq } from "drizzle-orm";
import {
	certificates,
	db,
	domains,
	forwardAuthSettings,
	organization,
	server,
	webServerSettings,
} from "../db";
import { networkContext } from "../utils/dns/resolution";
import { analyzeHostname } from "../utils/domain-scope";
import {
	hostnameMatchesCertificate,
	parseCertificate,
	verifyChain,
} from "../utils/tls/certificate";
import {
	type RouteTls,
	selectChallenge,
	type TlsPlan,
} from "../utils/tls/strategy";
import { withTraefikLock } from "../utils/traefik/lock";
import { challengeTarget } from "./dns-challenge";
import {
	failedHttpAuthorization,
	getStaticConfig,
	getTraefikAcmeResolvers,
	readAcmeCertificates,
	validateTraefikRoutingConfig,
} from "./traefik-runtime";
import {
	getWebServerSettings,
	recoverDashboardAssignment,
} from "./web-server-settings";

interface Target {
	applicationId?: string | null;
	previewDeploymentId?: string | null;
	composeId?: string | null;
}

const safeErrorCode = (error: unknown) => {
	const message = error instanceof Error ? error.message : String(error);
	const match = message.match(/\b[A-Z][A-Z0-9_]{3,}\b/);
	return match?.[0] ?? "TLS_RECONCILIATION_FAILED";
};

const reportReconciliationFailure = (route: string, error: unknown) => {
	console.warn("TLS reconciliation failed", route, safeErrorCode(error));
};

const organizationExists = async (
	organizationId: string | null | undefined,
) => {
	if (!organizationId) return false;
	const row = await db.query.organization.findFirst({
		where: eq(organization.id, organizationId),
		columns: { id: true },
	});
	return Boolean(row);
};

export async function domainTarget(route: Target) {
	const preview = route.previewDeploymentId
		? await db.query.previewDeployments.findFirst({
				where: (p, { eq }) =>
					eq(p.previewDeploymentId, route.previewDeploymentId!),
				columns: { applicationId: true },
			})
		: undefined;
	if (
		route.previewDeploymentId &&
		(!preview ||
			(route.applicationId && route.applicationId !== preview.applicationId))
	)
		throw new Error("DOMAIN_TARGET_REQUIRED");
	const appId = route.applicationId ?? preview?.applicationId;
	if (appId && route.composeId) throw new Error("DOMAIN_TARGET_REQUIRED");
	const fields = {
		columns: { serverId: true },
		with: {
			environment: { with: { project: { columns: { organizationId: true } } } },
		},
	} as const;
	const service = appId
		? await db.query.applications.findFirst({
				...fields,
				where: (a, { eq }) => eq(a.applicationId, appId),
			})
		: route.composeId
			? await db.query.compose.findFirst({
					...fields,
					where: (c, { eq }) => eq(c.composeId, route.composeId!),
				})
			: undefined;
	if (!service) throw new Error("DOMAIN_TARGET_REQUIRED");
	const organizationId = service.environment.project.organizationId;
	if (service.serverId) {
		const targetServer = await db.query.server.findFirst({
			where: eq(server.serverId, service.serverId),
			columns: { organizationId: true },
		});
		if (!targetServer || targetServer.organizationId !== organizationId)
			throw new Error("SERVER_ORGANIZATION_MISMATCH");
	}
	return { organizationId, serverId: service.serverId };
}

export async function effectiveEmail(
	serverId: string | null,
	provided?: string | null,
) {
	const { requireAcmeEmail } = await import("./acme-config");
	return requireAcmeEmail(serverId, provided);
}

export async function traefikOwns(serverId: string | null, host: string) {
	const { config, parseError } = await getStaticConfig(serverId);
	if (parseError || !config) throw new Error("TRAEFIK_CONFIGURATION_FAILED");
	const inventory = await readAcmeCertificates(
		serverId,
		getTraefikAcmeResolvers(config),
	);
	if (inventory.errors.some((e) => e.severity !== "info"))
		throw new Error("TRAEFIK_CONFIGURATION_FAILED");
	return inventory.certificates.some((c) =>
		c.domains.concat(c.sans).some((n) => hostnameMatchesCertificate(host, n)),
	);
}

export async function planTls(
	route: RouteTls & { customEntrypoint?: string | null },
	target: Pick<TlsPlan, "serverId" | "organizationId">,
	email?: string | null,
): Promise<TlsPlan | null> {
	if (!route.host) return null;
	const { hostname, valid, publicCertificateEligible } = analyzeHostname(
		route.host,
	);
	if (!valid) throw new Error("INVALID_HOSTNAME");
	const { serverId, organizationId } = target;
	const entrypoint =
		route.customEntrypoint || (route.https ? "websecure" : "web");
	const validate = async (fileCertificate = false) => {
		const result = await validateTraefikRoutingConfig({
			serverId,
			entrypoint,
			https: !!route.https,
			certificateType: route.certificateType,
			certResolver: route.customCertResolver,
			letsEncryptEmail: email,
			fileCertificate,
		});
		if (!result.ok) throw new Error(result.issues.join(" "));
	};
	if (
		!route.https ||
		!route.certificateType ||
		route.certificateType === "none"
	) {
		if (route.customEntrypoint) await validate();
		return null;
	}
	const plan = { serverId, organizationId, hostname };
	if (route.certificateType === "custom") {
		if (!route.customCertResolver) throw new Error("CUSTOM_RESOLVER_REQUIRED");
		const manual = await db.query.certificates.findFirst({
			where: eq(certificates.certificatePath, route.customCertResolver),
		});
		if (manual) {
			if (
				manual.organizationId !== organizationId ||
				manual.serverId !== serverId
			)
				throw new Error("CERTIFICATE_OWNERSHIP_CONFLICT");
			if (
				!parseCertificate(manual.certificateData).hostnames.some((n) =>
					hostnameMatchesCertificate(hostname, n),
				)
			)
				throw new Error("CERTIFICATE_HOSTNAME_MISMATCH");
			await validate(true);
			return {
				...plan,
				strategy: "existing-certificate",
				renewalOwner: "manual",
				certificateId: manual.certificateId,
				certificatePath: manual.certificatePath,
			};
		}
		await validate();
		return null;
	}
	if (!publicCertificateEligible)
		throw new Error("PUBLIC_CERTIFICATE_INELIGIBLE");
	const existing = await db.query.certificates.findMany({
		where: eq(certificates.organizationId, organizationId),
		columns: {
			certificateId: true,
			serverId: true,
			certificateData: true,
			certificatePath: true,
			notAfter: true,
		},
	});
	for (const cert of existing) {
		if (
			cert.serverId !== serverId ||
			!cert.notAfter ||
			cert.notAfter <= new Date()
		)
			continue;
		try {
			if (
				!parseCertificate(cert.certificateData).hostnames.some((n) =>
					hostnameMatchesCertificate(hostname, n),
				) ||
				!verifyChain(cert.certificateData, true)
			)
				continue;
		} catch {
			continue;
		}
		await validate(true);
		// Preserve the real renewal owner. A native certificate must stay under
		// the native engine; it must not become unmanaged because the route
		// currently reuses an existing certificate.
		const native = cert.certificatePath.startsWith("native-");
		return {
			...plan,
			strategy: native ? "native-dns-01" : "existing-certificate",
			renewalOwner: native ? "native-acme" : "manual",
			certificateId: cert.certificateId,
			certificatePath: cert.certificatePath,
		};
	}
	const { config } = await getStaticConfig(serverId);
	const acme = config?.certificatesResolvers?.letsencrypt?.acme;
	const view = await networkContext(hostname, serverId);
	const forced = process.env.AETHER_MAILER_DNS01_HOSTS?.split(",")
		.map((h) => h.trim())
		.filter(Boolean)
		.some((h) => hostnameMatchesCertificate(hostname, h));
	const http =
		forced ||
		route.customEntrypoint ||
		!acme?.httpChallenge ||
		process.env.AETHER_MAILER_HTTP01 === "disabled"
			? "unavailable"
			: process.env.AETHER_MAILER_HTTP01 === "verified"
				? "compatible"
				: "unknown";
	let strategy = selectChallenge(
		view,
		http,
		!!process.env.AETHER_MAILER_PUBLIC_DNS?.trim(),
	);
	if (
		strategy === "traefik-http-01" &&
		process.env.AETHER_MAILER_PUBLIC_DNS?.trim() &&
		(await failedHttpAuthorization(hostname, serverId))
	)
		strategy = "native-dns-01";
	// A persisted native route stays under the same owner across API retries.
	// The organization and server must both match the verified target.
	if (
		route.tlsPlan?.strategy === "native-dns-01" &&
		route.tlsPlan.hostname === hostname &&
		route.tlsPlan.organizationId === organizationId &&
		route.tlsPlan.serverId === serverId &&
		route.tlsPlan.renewalOwner !== "traefik-acme"
	)
		strategy = "native-dns-01";
	await effectiveEmail(serverId, email);
	if (strategy === "native-dns-01") {
		await validate(true);
		const prior = route.tlsPlan;
		const reusable =
			prior?.strategy === "native-dns-01" &&
			prior.hostname === hostname &&
			prior.organizationId === organizationId &&
			prior.serverId === serverId &&
			prior.renewalOwner === "native-acme";
		const ownedCertificate = reusable ? (prior.certificateId ?? null) : null;
		const ownedPath = reusable ? (prior.certificatePath ?? null) : null;
		const planResult: TlsPlan = {
			...plan,
			strategy: "native-dns-01",
			renewalOwner: "native-acme",
			certificateId: ownedCertificate,
			certificatePath: ownedPath,
		};
		if (await traefikOwns(serverId, hostname)) {
			return {
				...planResult,
				strategy: "existing-certificate",
				renewalOwner: "traefik-acme",
				certificateId: null,
				certificatePath: null,
			};
		}
		if (!process.env.AETHER_MAILER_PUBLIC_DNS?.trim())
			throw new Error("PUBLIC_DNS_RESOLVER_REQUIRED");
		await challengeTarget(organizationId, hostname);
		return planResult;
	} else await validate();
	return {
		...plan,
		strategy,
		renewalOwner: strategy === "traefik-http-01" ? "traefik-acme" : undefined,
	};
}

export async function planDomain(
	route: RouteTls & Target & { customEntrypoint?: string | null },
) {
	if (!route.https && !route.customEntrypoint) return null;
	return planTls(route, await domainTarget(route));
}

const samePlan = (a: TlsPlan | undefined | null, b: TlsPlan | null) => {
	if (!a && !b) return true;
	if (!a || !b) return false;
	return (
		a.strategy === b.strategy &&
		a.organizationId === b.organizationId &&
		a.serverId === b.serverId &&
		a.hostname === b.hostname &&
		(a.renewalOwner ?? null) === (b.renewalOwner ?? null) &&
		(a.certificateId ?? null) === (b.certificateId ?? null) &&
		(a.certificatePath ?? null) === (b.certificatePath ?? null) &&
		(a.redeployRequired ?? false) === (b.redeployRequired ?? false)
	);
};

const applyApplicationDomainPlan = async (
	route: {
		domainId: string;
		applicationId?: string | null;
		previewDeploymentId?: string | null;
	},
	next: TlsPlan,
) => {
	const { findDomainById } = await import("./domain");
	const { findPreviewDeploymentById } = await import("./preview-deployment");
	const { findApplicationById } = await import("./application");
	const { manageDomain } = await import("../utils/traefik/domain");
	const domain = await findDomainById(route.domainId);
	let applicationId = route.applicationId ?? null;
	let appName: string | undefined;
	if (!applicationId && route.previewDeploymentId) {
		const preview = await findPreviewDeploymentById(route.previewDeploymentId);
		applicationId = preview.applicationId;
		appName = preview.appName;
	}
	if (!applicationId) throw new Error("DOMAIN_TARGET_REQUIRED");
	const application = await findApplicationById(applicationId);
	if (appName) application.appName = appName;
	await manageDomain(application, { ...domain, tlsPlan: next });
};

/**
 * Re-evaluate existing routes. Routes without a TLS plan (or with stale,
 * invalid plans) are migrated to the adaptive model safely. Valid existing
 * certificates are reused through `planTls`; no user recreation is required.
 * Compose routes only persist the plan (`redeployRequired`) and never restart
 * production applications silently. File-provider routes are regenerated and
 * applied before the new plan is persisted.
 */
export async function reconcileTlsPlans(
	options: { persist?: boolean } = {},
): Promise<TlsPlan[]> {
	const persist = options.persist !== false;
	const plans: TlsPlan[] = [];
	const rows = await db.query.domains.findMany({
		where: eq(domains.enabled, true),
		columns: {
			domainId: true,
			applicationId: true,
			composeId: true,
			previewDeploymentId: true,
			host: true,
			https: true,
			certificateType: true,
			customCertResolver: true,
			customEntrypoint: true,
			tlsPlan: true,
			domainType: true,
		},
	});
	for (const route of rows) {
		if (!route.https || route.certificateType !== "letsencrypt" || !route.host)
			continue;
		let target: { organizationId: string; serverId: string | null };
		try {
			target = await domainTarget(route);
		} catch (error) {
			reportReconciliationFailure(route.domainId, error);
			continue;
		}
		const hostname = analyzeHostname(route.host).hostname;
		const current = route.tlsPlan;
		const validCurrent =
			current &&
			current.hostname === hostname &&
			current.organizationId === target.organizationId &&
			current.serverId === target.serverId;
		if (validCurrent && current.strategy === "native-dns-01") {
			plans.push(current);
			continue;
		}
		try {
			const next = await planTls(
				{ ...route, host: hostname, tlsPlan: validCurrent ? current : null },
				target,
			);
			const changed = !samePlan(current, next);
			if (!changed) {
				if (next?.strategy === "native-dns-01") plans.push(next);
				continue;
			}
			if (route.domainType === "compose") {
				const stored = next ? { ...next, redeployRequired: true } : null;
				if (persist)
					await db
						.update(domains)
						.set({ tlsPlan: stored })
						.where(eq(domains.domainId, route.domainId));
				if (stored?.strategy === "native-dns-01") plans.push(stored);
				continue;
			}
			if (persist && next) await applyApplicationDomainPlan(route, next);
			if (persist)
				await db
					.update(domains)
					.set({ tlsPlan: next })
					.where(eq(domains.domainId, route.domainId));
			if (next?.strategy === "native-dns-01") plans.push(next);
		} catch (error) {
			// A DNS, provider or apply failure on one route must not block others.
			reportReconciliationFailure(route.domainId, error);
		}
	}
	// Control plane (web server) route. The dashboard is instance-global and
	// therefore has no organization column; it can only reuse an explicit
	// persisted plan owner that still exists. Never pick the first organization.
	try {
		await withTraefikLock({ resource: "file:aether-mailer" }, async (lock) => {
			if (persist) await recoverDashboardAssignment();
			const settings = await getWebServerSettings();
			if (
				!settings?.https ||
				!settings.host ||
				settings.certificateType !== "letsencrypt"
			)
				return;
			const hostname = analyzeHostname(settings.host).hostname;
			const current = settings.tlsPlan;
			if (
				current?.serverId !== null ||
				!current.organizationId ||
				!(await organizationExists(current.organizationId))
			) {
				throw new Error("TLS_PLAN_OWNERSHIP_UNRESOLVED");
			}
			const valid = current.hostname === hostname;
			if (valid && current.strategy === "native-dns-01") {
				plans.push(current);
				return;
			}
			const next = await planTls(
				{ ...settings, host: hostname, tlsPlan: valid ? current : null },
				{ organizationId: current.organizationId, serverId: null },
			);
			if (persist && !samePlan(current, next)) {
				const { updateServerTraefik } = await import(
					"../utils/traefik/web-server"
				);
				await updateServerTraefik({ ...settings, tlsPlan: next }, hostname);
				await lock.assertOwned();
				if (persist)
					await db
						.update(webServerSettings)
						.set({ tlsPlan: next })
						.where(eq(webServerSettings.id, settings.id));
			}
			if (next?.strategy === "native-dns-01") plans.push(next);
		});
	} catch (error) {
		reportReconciliationFailure("control-plane", error);
	}
	// ForwardAuth route. Remote ownership comes from the managed server row.
	// The local ForwardAuth route is instance-global and needs an explicit
	// persisted owner; never infer one from an arbitrary organization.
	try {
		const auth = await db.query.forwardAuthSettings.findMany({
			columns: {
				forwardAuthSettingsId: true,
				authDomain: true,
				https: true,
				certificateType: true,
				customCertResolver: true,
				tlsPlan: true,
				serverId: true,
			},
		});
		for (const route of auth) {
			if (
				!route.https ||
				route.certificateType !== "letsencrypt" ||
				!route.authDomain
			)
				continue;
			const hostname = analyzeHostname(route.authDomain).hostname;
			const current = route.tlsPlan;
			let owner: string | null = null;
			if (route.serverId) {
				const targetServer = await db.query.server.findFirst({
					where: eq(server.serverId, route.serverId),
					columns: { organizationId: true },
				});
				if (!targetServer) {
					reportReconciliationFailure(
						route.forwardAuthSettingsId,
						new Error("SERVER_OWNERSHIP_UNRESOLVED"),
					);
					continue;
				}
				if (
					current?.organizationId &&
					current.organizationId !== targetServer.organizationId
				) {
					reportReconciliationFailure(
						route.forwardAuthSettingsId,
						new Error("CERTIFICATE_OWNERSHIP_CONFLICT"),
					);
					continue;
				}
				owner = targetServer.organizationId;
			} else {
				if (
					!current?.organizationId ||
					!(await organizationExists(current.organizationId))
				) {
					reportReconciliationFailure(
						route.forwardAuthSettingsId,
						new Error("TLS_PLAN_OWNERSHIP_UNRESOLVED"),
					);
					continue;
				}
				owner = current.organizationId;
			}
			const valid = Boolean(
				current &&
					current.hostname === hostname &&
					current.serverId === (route.serverId ?? null) &&
					current.organizationId === owner,
			);
			if (valid && current?.strategy === "native-dns-01") {
				plans.push(current);
				continue;
			}
			try {
				const next = await planTls(
					{ ...route, host: hostname, tlsPlan: valid ? current : null },
					{ organizationId: owner, serverId: route.serverId ?? null },
				);
				if (persist && !samePlan(current, next)) {
					const { manageForwardAuthDomain } = await import(
						"../utils/traefik/forward-auth"
					);
					await manageForwardAuthDomain(route.serverId ?? null, {
						authDomain: hostname,
						https: route.https,
						certificateType: route.certificateType,
						customCertResolver: route.customCertResolver,
						tlsPlan: next,
					});
					if (persist) {
						await db
							.update(forwardAuthSettings)
							.set({ tlsPlan: next })
							.where(
								eq(
									forwardAuthSettings.forwardAuthSettingsId,
									route.forwardAuthSettingsId,
								),
							);
					}
				}
				if (next?.strategy === "native-dns-01") plans.push(next);
			} catch (error) {
				reportReconciliationFailure(route.forwardAuthSettingsId, error);
			}
		}
	} catch (error) {
		reportReconciliationFailure("forward-auth", error);
	}
	return plans;
}

export async function nativeRoutes() {
	return await reconcileTlsPlans({ persist: true });
}
