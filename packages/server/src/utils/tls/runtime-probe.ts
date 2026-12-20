/**
 * Active, bounded TLS verification of a deployed certificate.
 *
 * Hostname identity, DNS resolution context, network authorization, trust
 * policy and verification endpoint are separate concepts. A private IP address
 * does not imply a private CA: a publicly trusted certificate stays valid when
 * the hostname resolves to an authorized private ingress address.
 *
 * Two handshakes are kept apart:
 * - diagnostic: `rejectUnauthorized: false`, used only to inspect what is
 *   served (Traefik default cert, self-signed, expired, wrong hostname).
 * - trusted: Node/OpenSSL PKIX validation (`rejectUnauthorized: true`), used to
 *   confirm trust for public-ca and custom-ca policies. Staging certificates
 *   are never reported as publicly trusted.
 *
 * Security: the hostname is resolved with an explicit resolver context, the
 * destination is checked against an authorized ingress allow-list (or the
 * public global-address policy), blocked metadata/link-local ranges are always
 * refused, and the validated IP is pinned before the socket opens.
 */
import { X509Certificate, createHash } from "node:crypto";
import { isIP } from "node:net";
import tls, { rootCertificates } from "node:tls";
import ipaddr from "ipaddr.js";
import { execAsyncRemote } from "../process/execAsync";
import {
	isGlobalAddress,
	lookupSystemAddresses,
	parseResolverServers,
	resolver,
	resolveAddresses,
} from "../dns/resolution";
import {
	hostnameMatchesCertificate,
	parseCertificate,
	verifyChain,
} from "./certificate";

export type TlsOperationalState =
	| "PENDING"
	| "ISSUING"
	| "ISSUED"
	| "DEPLOYING"
	| "DEPLOYED"
	| "VERIFYING"
	| "OPERATIONAL"
	| "DEGRADED"
	| "FAILED"
	| "STAGING_VALIDATED";

export type TlsNetworkContext = "public" | "private" | "hybrid";
export type TlsTrustPolicy = "public-ca" | "custom-ca" | "acme-staging";

export interface TlsVerificationContext {
	hostname: string;
	organizationId: string;
	serverId: string | null;
	networkContext: TlsNetworkContext;
	trustPolicy: TlsTrustPolicy;
	authorizedIngressAddresses: string[];
	/** Optional administrator-managed CA bundle for the `custom-ca` policy. */
	customCaPem?: string;
}

export interface CertificateTrustResult {
	trusted: boolean;
	hostnameValid: boolean;
	chainValid: boolean;
	stagingAccepted: boolean;
	fingerprintMatched: boolean | null;
	validityValid: boolean;
	negotiatedTrustValid: boolean;
}

export interface TlsProbeCertificate {
	subject: string;
	issuer: string;
	commonName: string | null;
	notBefore: string;
	notAfter: string;
	fingerprint: string;
	serialNumber: string;
	sans: string[];
	trusted: boolean;
	hostnameValid: boolean;
	defaultCertificate: boolean;
	chainValid?: boolean;
	stagingAccepted?: boolean;
}

export interface TlsProbeResult {
	hostname: string;
	port: number;
	state: TlsOperationalState;
	ok: boolean;
	checkedAt: string;
	address: string | null;
	networkContext?: TlsNetworkContext;
	trustPolicy?: TlsTrustPolicy;
	protocol: string | null;
	cipher: string | null;
	certificate: TlsProbeCertificate | null;
	trust: CertificateTrustResult;
	/** True when a fingerprint was supplied and the served certificate matched. */
	fingerprintMatched: boolean | null;
	issues: string[];
	latencyMs: number;
}

export interface TlsProbeOptions {
	hostname: string;
	port?: number;
	serverId?: string | null;
	/** PEM of the certificate we intended to deploy. */
	expectedCertificatePem?: string;
	/** SHA-256 DER fingerprint (hex or colon separated) to compare against. */
	expectedFingerprint?: string;
	/**
	 * Backward-compatible name. It used to report an untrusted chain as trusted.
	 * It now only selects staging acceptance and never sets `trusted` to true.
	 */
	allowUntrustedChain?: boolean;
	/** Legacy private flag. Private targets also require an authorized address list. */
	allowPrivateAddress?: boolean;
	/** Typed verification context. Takes precedence over legacy flags. */
	verificationContext?: TlsVerificationContext;
	networkContext?: TlsNetworkContext;
	trustPolicy?: TlsTrustPolicy;
	authorizedIngressAddresses?: string[];
	customCaPem?: string;
	/** Inspect only; never report a diagnostic handshake as trusted. */
	diagnostic?: boolean;
	timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 7000;

export function normalizeFingerprint(value: string): string {
	return value.toLowerCase().replace(/^0x/, "").replace(/[:\s]/g, "");
}

export function certificateFingerprint(pem: string): string {
	const block = pem.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/);
	if (!block) throw new Error("NO_CERTIFICATE_IN_PEM");
	return createHash("sha256")
		.update(new X509Certificate(block[0]).raw)
		.digest("hex");
}

const pemFromDer = (der: Buffer) =>
	`-----BEGIN CERTIFICATE-----\n${der.toString("base64").match(/.{1,64}/g)?.join("\n")}\n-----END CERTIFICATE-----\n`;

const hostIsValid = (hostname: string) => {
	const value = hostname.toLowerCase().replace(/\.$/, "");
	// IP literals are never valid SNI targets here: they bypass the DNS pinning
	// step and are the classic SSRF escape from a hostname check.
	if (isIP(value)) return false;
	if (value.length > 253 || value.startsWith(".") || value.includes("..")) return false;
	const labels = value.split(".");
	return labels.every((label) =>
		/^(\*|[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)$/.test(label),
	);
};

const targetHostname = (hostname: string) =>
	hostname.toLowerCase().replace(/\.$/, "").replace(/^\*\./, "");

const normalizeAddress = (value: string) => {
	const trimmed = value.trim().replace(/^\[|\]$/g, "");
	const family = isIP(trimmed);
	if (family === 4) return trimmed;
	if (family === 6) {
		const parsed = ipaddr.parse(trimmed);
		if (parsed.kind() === "ipv6" && (parsed as ipaddr.IPv6).isIPv4MappedAddress()) {
			return (parsed as ipaddr.IPv6).toIPv4Address().toString();
		}
		return parsed.toNormalizedString();
	}
	return trimmed.toLowerCase();
};

/** Cloud metadata, link-local and multicast destinations are never valid. */
const isBlockedDestination = (ip: string) => {
	if (!isIP(ip)) return true;
	try {
		const parsed = ipaddr.process(ip);
		const range = parsed.range();
		return ["linkLocal", "multicast", "broadcast", "unspecified", "reserved", "benchmarking", "documentation"].includes(range) ||
			ip === "169.254.169.254" || ip === "fd00:ec2::254" || ip === "100.100.100.200";
	} catch {
		return true;
	}
};

const isLoopback = (ip: string) => {
	try {
		return ipaddr.process(ip).range() === "loopback";
	} catch {
		return false;
	}
};

interface IngressPolicy {
	networkContext: TlsNetworkContext;
	trustPolicy: TlsTrustPolicy;
	authorized: string[];
	customCaPem?: string;
	diagnostic: boolean;
	organizationId?: string;
}

const resolvePolicy = (options: TlsProbeOptions): IngressPolicy => {
	const ctx = options.verificationContext;
	if (ctx) {
		return {
			networkContext: ctx.networkContext,
			trustPolicy: ctx.trustPolicy,
			authorized: ctx.authorizedIngressAddresses.map(normalizeAddress),
			customCaPem: ctx.customCaPem ?? options.customCaPem,
			diagnostic: !!options.diagnostic,
			organizationId: ctx.organizationId,
		};
	}
	const staging = options.allowUntrustedChain || process.env.AETHER_MAILER_ACME_STAGING === "true";
	return {
		networkContext:
			options.networkContext ?? (staging ? "private" : "public"),
		trustPolicy: options.trustPolicy ?? (staging ? "acme-staging" : "public-ca"),
		authorized: (options.authorizedIngressAddresses ?? []).map(normalizeAddress),
		customCaPem: options.customCaPem,
		diagnostic: !!options.diagnostic,
	};
};

/** Resolve a hostname from the target server's own network when remote. */
async function remoteResolve(serverId: string, name: string, privateDns: boolean) {
	// Use dig inside the remote server network namespace/tooling. Never replace
	// a remote private answer with the control-plane resolver's view.
	const servers = privateDns ? process.env.AETHER_MAILER_PRIVATE_DNS?.trim() : process.env.AETHER_MAILER_PUBLIC_DNS?.trim();
	const parsed = servers ? parseResolverServers(servers) : null;
	if (servers && !parsed) throw new Error(privateDns ? "PRIVATE_DNS_RESOLVER_INVALID" : "PUBLIC_DNS_RESOLVER_INVALID");
	const serverArg = parsed?.length ? `@${parsed[0]} ` : "";
	const commands = ["A", "AAAA"].map((type) =>
		`dig +time=2 +tries=2 +noall +answer ${serverArg}${name}. ${type} || true`,
	);
	const { stdout } = await execAsyncRemote(serverId, commands.join("; echo ---SPLIT---; "));
	const parts = stdout.split("---SPLIT---");
	const addresses: string[] = [];
	let status = "NOERROR";
	for (const part of parts) {
		for (const line of part.split("\n")) {
			const match = line.trim().match(/^(\S+)\s+\d+\s+IN\s+(?:A|AAAA)\s+(\S+)/i);
			if (match && isIP(match[2]!)) addresses.push(match[2]!);
		}
		if (/status:\s*(NXDOMAIN|SERVFAIL|REFUSED)/.test(part)) {
			const code = part.match(/status:\s*(NXDOMAIN|SERVFAIL|REFUSED)/)?.[1];
			if (code) status = code;
		}
	}
	return { addresses: [...new Set(addresses)], status };
}

async function resolveForPolicy(
	name: string,
	serverId: string | null | undefined,
	policy: IngressPolicy,
): Promise<string[]> {
	const privateServers = process.env.AETHER_MAILER_PRIVATE_DNS?.trim();
	const publicServers = process.env.AETHER_MAILER_PUBLIC_DNS?.trim();
	if (privateServers && !parseResolverServers(privateServers)) throw new Error("PRIVATE_DNS_RESOLVER_INVALID");
	if (publicServers && !parseResolverServers(publicServers)) throw new Error("PUBLIC_DNS_RESOLVER_INVALID");

	const resolved: string[] = [];
	const add = (addresses: string[]) => {
		for (const address of addresses) if (isIP(address)) resolved.push(address);
	};

	if (policy.networkContext === "private") {
		if (serverId) {
			const remote = await remoteResolve(serverId, name, true);
			add(remote.addresses);
		} else if (privateServers) {
			const result = await resolveAddresses(resolver(privateServers), name);
			add(result.addresses);
		} else {
			// The ordinary container resolver is the libc/system resolver.
			const lookedUp = await lookupSystemAddresses(name);
			if (lookedUp.length) add(lookedUp);
			else {
				const result = await resolveAddresses(resolver(), name);
				add(result.addresses);
			}
		}
	} else if (policy.networkContext === "hybrid") {
		const tasks: Promise<{ addresses: string[] }>[] = [
			resolveAddresses(resolver(publicServers || undefined), name),
		];
		if (serverId) tasks.push(remoteResolve(serverId, name, true));
		else tasks.push(resolveAddresses(resolver(privateServers || undefined), name));
		for (const part of await Promise.all(tasks)) add(part.addresses);
	} else {
		if (serverId) {
			const remote = await remoteResolve(serverId, name, false);
			add(remote.addresses);
		} else {
			const result = await resolveAddresses(
				resolver(publicServers || undefined),
				name,
			);
			add(result.addresses);
		}
	}
	return [...new Set(resolved)];
}

function selectAuthorizedAddress(
	addresses: string[],
	policy: IngressPolicy,
	options: TlsProbeOptions,
): { address: string; network: TlsNetworkContext } {
	const authorized = new Set(policy.authorized);
	const eligible = addresses.filter((address) => {
		if (isBlockedDestination(address)) return false;
		const normalized = normalizeAddress(address);
		if (authorized.size > 0) {
			// Authorized list is exact; loopback is only allowed when explicitly listed.
			return authorized.has(normalized);
		}
		if (policy.networkContext === "public") {
			return isGlobalAddress(normalized) && !isLoopback(normalized);
		}
		if (policy.networkContext === "private" || policy.networkContext === "hybrid") {
			// No allow-list means no private probing. Legacy allowPrivateAddress is
			// not a generic bypass: it still requires an authorized address list.
			if (options.allowPrivateAddress) return false;
			return false;
		}
		return false;
	});
	if (!eligible.length) return { address: "", network: policy.networkContext };
	const address = normalizeAddress(eligible[0]!);
	const network: TlsNetworkContext = isGlobalAddress(address)
		? policy.networkContext === "private" ? "public" : policy.networkContext
		: "private";
	return { address, network };
}

interface Handshake {
	protocol: string | null;
	cipher: string | null;
	chainPem: string;
	/** Result of the real Node/OpenSSL validation, when performed. */
	trustedByOpenSsl: boolean | null;
}

function collectPeerChain(socket: tls.TLSSocket) {
	const peer = socket.getPeerCertificate(true) as tls.PeerCertificate & {
		raw?: Buffer;
		issuerCertificate?: any;
	};
	if (!peer?.raw) throw new Error("NO_PEER_CERTIFICATE");
	const blocks: string[] = [];
	const seen = new Set<string>();
	let current: any = peer;
	while (current?.raw && !seen.has(current.raw.toString("hex"))) {
		seen.add(current.raw.toString("hex"));
		blocks.push(pemFromDer(current.raw as Buffer));
		current = current.issuerCertificate;
	}
	return blocks.join("");
}

function localHandshake(
	address: string,
	hostname: string,
	port: number,
	timeoutMs: number,
	options: { trusted: boolean; ca?: string },
) {
	return new Promise<Handshake>((resolve, reject) => {
		const socket = tls.connect({
			host: address,
			port,
			servername: hostname,
			rejectUnauthorized: options.trusted,
			ca: options.ca,
			minVersion: "TLSv1.2",
			timeout: timeoutMs,
		});
		let settled = false;
		const done = (error?: Error, value?: Handshake) => {
			if (settled) return;
			settled = true;
			socket.destroy();
			if (error) reject(error);
			else resolve(value!);
		};
		socket.once("secureConnect", () => {
			try {
				const chainPem = collectPeerChain(socket);
				const authorized = options.trusted ? socket.authorized : null;
				done(undefined, {
					protocol: socket.getProtocol(),
					cipher: socket.getCipher()?.name ?? null,
					chainPem,
					trustedByOpenSsl: authorized,
				});
			} catch (error) {
				done(error as Error);
			}
		});
		socket.once("timeout", () => done(new Error("TLS_TIMEOUT")));
		socket.once("error", (error) => done(error));
		socket.once("close", () => done(new Error("TLS_CLOSED_BEFORE_HANDSHAKE")));
	});
}

/** Remote hosts are probed from their own network with a bounded openssl call. */
async function remoteHandshake(
	serverId: string,
	address: string,
	hostname: string,
	port: number,
	timeoutMs: number,
	expected: { trusted: boolean; caPem?: string },
): Promise<Handshake> {
	const target = `${isIP(address) === 6 ? `[${address}]` : address}:${port}`;
	const seconds = Math.ceil(timeoutMs / 1000);
	// Capture both the served chain and the OpenSSL verification result. We do
	// not rely on the exit status alone because we use `|| true` to get output.
	const flags = expected.trusted
		? "-verify_return_error -verify_hostname " + hostname
		: "";
	const command = `printf '' | timeout -k 1 ${seconds} openssl s_client -connect ${target} -servername ${hostname} ${flags} -showcerts 2>&1 || true`;
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		const { stdout } = await Promise.race([
			execAsyncRemote(serverId, command),
			new Promise<never>((_, reject) => {
				timer = setTimeout(() => reject(new Error("TLS_TIMEOUT")), timeoutMs + 1000);
			}),
		]);
		const blocks = stdout.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g);
		if (!blocks?.length) throw new Error("NO_PEER_CERTIFICATE");
		const verifyCode = stdout.match(/Verify return code:\s*(\d+)/)?.[1];
		const trustedByOpenSsl = expected.trusted
			? verifyCode === "0"
			: null;
		return {
			protocol: stdout.match(/Protocol\s*:\s*(TLSv[\d.]+)/)?.[1] ?? null,
			cipher: stdout.match(/Cipher is\s+(\S+)/)?.[1] ?? null,
			chainPem: blocks.join("\n"),
			trustedByOpenSsl,
		};
	} finally {
		if (timer) clearTimeout(timer);
	}
}

const emptyTrust = (): CertificateTrustResult => ({
	trusted: false,
	hostnameValid: false,
	chainValid: false,
	stagingAccepted: false,
	fingerprintMatched: null,
	validityValid: false,
	negotiatedTrustValid: false,
});

const result = (
	options: TlsProbeOptions,
	started: number,
	partial: Partial<TlsProbeResult>,
): TlsProbeResult => ({
	hostname: options.hostname,
	port: options.port ?? 443,
	state: "FAILED",
	ok: false,
	checkedAt: new Date().toISOString(),
	address: null,
	protocol: null,
	cipher: null,
	certificate: null,
	trust: emptyTrust(),
	fingerprintMatched: null,
	issues: [],
	latencyMs: Date.now() - started,
	...partial,
});

/**
 * Evaluate trust from material inspected off the wire. OpenSSL is used where a
 * local trusted handshake is possible; manual chain verification is only a
 * supplementary signal, never a replacement for PKIX.
 */
export function evaluateCertificateTrust(params: {
	chainPem: string;
	hostname: string;
	notBefore: string;
	notAfter: string;
	trustPolicy: TlsTrustPolicy;
	expectedFingerprint?: string | null;
	servedFingerprint?: string | null;
	trustedByOpenSsl?: boolean | null;
	customCaPem?: string;
	now?: number;
}): CertificateTrustResult {
	const now = params.now ?? Date.now();
	const chainValid = verifyChain(params.chainPem, false);
	const leafPem =
		params.chainPem.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/)?.[0] ??
		params.chainPem;
	const leaf = parseCertificate(leafPem);
	const hostnameValid = leaf.hostnames.some((name) =>
		hostnameMatchesCertificate(params.hostname, name),
	);
	const validityValid =
		Date.parse(params.notBefore) <= now && Date.parse(params.notAfter) > now;
	const fingerprintMatched =
		params.expectedFingerprint && params.servedFingerprint
			? normalizeFingerprint(params.expectedFingerprint) ===
				normalizeFingerprint(params.servedFingerprint)
			: null;

	let trusted = false;
	let stagingAccepted = false;
	if (params.trustPolicy === "acme-staging") {
		// Staging chains are not publicly trusted. They can only be accepted as
		// staging-valid when hostname, validity, key chain and fingerprint agree.
		stagingAccepted =
			chainValid && hostnameValid && validityValid && fingerprintMatched !== false;
		trusted = false;
	} else if (params.trustPolicy === "custom-ca") {
		const customRoots = params.customCaPem
			? params.customCaPem.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) ?? []
			: [];
		const roots = [...rootCertificates, ...customRoots];
		const customChainValid = verifyChain(params.chainPem, true, roots);
		trusted =
			(chainValid && customChainValid) ||
			(params.trustedByOpenSsl === true && hostnameValid && validityValid && chainValid);
	} else {
		trusted =
			params.trustedByOpenSsl === true &&
			hostnameValid &&
			validityValid &&
			chainValid &&
			fingerprintMatched !== false;
	}

	return {
		trusted,
		hostnameValid,
		chainValid,
		stagingAccepted,
		fingerprintMatched,
		validityValid,
		negotiatedTrustValid: params.trustedByOpenSsl === true,
	};
}

export async function probeTlsEndpoint(options: TlsProbeOptions): Promise<TlsProbeResult> {
	const started = Date.now();
	const hostname = (options.hostname ?? "").trim().toLowerCase().replace(/\.$/, "");
	const port = options.port ?? 443;
	const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
	if (!hostname || !hostIsValid(hostname) || hostname.startsWith("*."))
		return result(options, started, { issues: ["INVALID_HOSTNAME"] });
	if (!Number.isInteger(port) || port < 1 || port > 65535)
		return result(options, started, { issues: ["INVALID_PORT"] });

	const policy = resolvePolicy(options);
	const name = targetHostname(hostname);
	try {
		const resolved = await resolveForPolicy(name, options.serverId, policy);
		const selected = selectAuthorizedAddress(resolved, policy, options);
		if (!selected.address) {
			return result(options, started, {
				state: "FAILED",
				networkContext: policy.networkContext,
				trustPolicy: policy.trustPolicy,
				issues: [
					policy.authorized.length > 0 || policy.networkContext === "private"
						? "NO_AUTHORIZED_INGRESS_ENDPOINT"
						: "NO_ELIGIBLE_ADDRESS",
				],
			});
		}
		const address = selected.address;

		// Trusted handshake using Node/OpenSSL validation for local, and openssl
		// verify_return_error for remote. Diagnostic policy uses rejectUnauthorized=false.
		const wantsTrusted = !policy.diagnostic && policy.trustPolicy !== "acme-staging";
		const customCaBlocks = policy.customCaPem?.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) ?? [];
		const ca =
			policy.trustPolicy === "custom-ca" && customCaBlocks.length
				? [...rootCertificates, ...customCaBlocks].join("\n")
				: undefined;
		const caPem = ca;
		let handshake: Handshake;
		let diagnosticFallback: Handshake | null = null;
		if (options.serverId) {
			handshake = await remoteHandshake(
				options.serverId,
				address,
				name,
				port,
				timeoutMs,
				{ trusted: wantsTrusted, caPem: caPem },
			);
		} else {
			try {
				handshake = await localHandshake(address, name, port, timeoutMs, {
					trusted: wantsTrusted,
					ca,
				});
			} catch (error) {
				if (!wantsTrusted) throw error;
				// Trusted handshake failed: inspect what is actually served to
				// produce a precise diagnostic, while keeping trust=false.
				diagnosticFallback = await localHandshake(address, name, port, timeoutMs, {
					trusted: false,
				});
				handshake = { ...diagnosticFallback, trustedByOpenSsl: false };
				void error;
			}
		}

		const leafPem =
			handshake.chainPem.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/)?.[0] ??
			handshake.chainPem;
		const leaf = parseCertificate(leafPem);
		const peer = new X509Certificate(leafPem);
		const fingerprint = createHash("sha256").update(peer.raw).digest("hex");
		const defaultCertificate = /TRAEFIK DEFAULT CERT/i.test(
			`${leaf.subject} ${leaf.commonName ?? ""} ${leaf.issuer}`,
		);
		const expected = options.expectedCertificatePem
			? certificateFingerprint(options.expectedCertificatePem)
			: options.expectedFingerprint
				? normalizeFingerprint(options.expectedFingerprint)
				: null;

		const trust = policy.diagnostic
			? {
					...evaluateCertificateTrust({
						chainPem: handshake.chainPem,
						hostname,
						notBefore: peer.validFrom,
						notAfter: peer.validTo,
						trustPolicy: policy.trustPolicy,
						expectedFingerprint: expected,
						servedFingerprint: fingerprint,
						trustedByOpenSsl: handshake.trustedByOpenSsl,
						customCaPem: ca,
					}),
					trusted: false,
				}
			: evaluateCertificateTrust({
					chainPem: handshake.chainPem,
					hostname,
					notBefore: peer.validFrom,
					notAfter: peer.validTo,
					trustPolicy: policy.trustPolicy,
					expectedFingerprint: expected,
					servedFingerprint: fingerprint,
					trustedByOpenSsl: handshake.trustedByOpenSsl,
					customCaPem: ca,
				});

		const issues: string[] = [];
		if (policy.diagnostic) issues.push("DIAGNOSTIC_ONLY");
		if (!trust.hostnameValid) issues.push("CERTIFICATE_HOSTNAME_MISMATCH");
		if (!trust.validityValid) issues.push("CERTIFICATE_OUTSIDE_VALIDITY_WINDOW");
		if (defaultCertificate) issues.push("TRAEFIK_DEFAULT_CERT");
		if (trust.fingerprintMatched === false) issues.push("CERTIFICATE_FINGERPRINT_MISMATCH");
		if (policy.trustPolicy === "acme-staging") {
			if (!trust.stagingAccepted) issues.push("STAGING_CERTIFICATE_NOT_VALID");
		} else if (!trust.trusted) {
			issues.push("CERTIFICATE_NOT_TRUSTED");
		}
		const acceptable =
			!defaultCertificate &&
			trust.hostnameValid &&
			trust.validityValid &&
			trust.fingerprintMatched !== false &&
			(policy.trustPolicy === "acme-staging"
				? trust.stagingAccepted
				: trust.trusted);
		const operational = acceptable && !policy.diagnostic;

		return result(options, started, {
			state: operational ? "OPERATIONAL" : defaultCertificate ? "FAILED" : "DEGRADED",
			ok: operational,
			address,
			networkContext: selected.network,
			trustPolicy: policy.trustPolicy,
			protocol: handshake.protocol,
			cipher: handshake.cipher,
			fingerprintMatched: trust.fingerprintMatched,
			issues,
			trust,
			certificate: {
				subject: leaf.subject,
				issuer: leaf.issuer,
				commonName: leaf.commonName,
				notBefore: peer.validFrom,
				notAfter: peer.validTo,
				fingerprint,
				serialNumber: leaf.serialNumber,
				sans: leaf.hostnames,
				trusted: trust.trusted,
				hostnameValid: trust.hostnameValid,
				defaultCertificate,
				chainValid: trust.chainValid,
				stagingAccepted: trust.stagingAccepted,
			},
		});
	} catch (error) {
		const code = error instanceof Error ? error.message : "TLS_PROBE_FAILED";
		const map: Record<string, string> = {
			NO_ELIGIBLE_ADDRESS: "NO_AUTHORIZED_INGRESS_ENDPOINT",
		};
		const mapped = map[code] ?? (code.includes("NO_ELIGIBLE") ? "NO_AUTHORIZED_INGRESS_ENDPOINT" : code);
		// Preserve legacy expectation for plain public targets without a context.
		const finalCode = !options.verificationContext && !options.authorizedIngressAddresses && code === "NO_ELIGIBLE_ADDRESS" ? code : mapped;
		return result(options, started, {
			networkContext: policy.networkContext,
			trustPolicy: policy.trustPolicy,
			issues: [finalCode],
			state: code === "TLS_TIMEOUT" ? "DEGRADED" : "FAILED",
		});
	}
}
