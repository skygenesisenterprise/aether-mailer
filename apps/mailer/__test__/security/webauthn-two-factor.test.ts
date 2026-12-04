import {
	parseCredentialTransports,
	resolveWebAuthnRequestContext,
	toSecurityKeySummary,
} from "@aether-mailer/server/lib/plugins/webauthn-two-factor";
import { describe, expect, it } from "vitest";

describe("resolveWebAuthnRequestContext", () => {
	it("derives the relying party from the request origin", () => {
		expect(
			resolveWebAuthnRequestContext({
				requestOrigin: "https://aether-mailer.example.com",
			}),
		).toEqual({
			rpID: "aether-mailer.example.com",
			origin: "https://aether-mailer.example.com",
		});
	});

	it("keeps the port in the expected origin", () => {
		expect(
			resolveWebAuthnRequestContext({
				requestOrigin: "http://localhost:3000",
			}),
		).toEqual({ rpID: "localhost", origin: "http://localhost:3000" });
	});

	it("accepts a host that differs from BETTER_AUTH_URL", () => {
		// The dashboard proxied through a tunnel or reached as 127.0.0.1 still
		// runs the ceremony on that host, so it is the relying party.
		expect(
			resolveWebAuthnRequestContext({
				requestOrigin: "https://aether-mailer.ngrok-free.app",
			}),
		).toEqual({
			rpID: "aether-mailer.ngrok-free.app",
			origin: "https://aether-mailer.ngrok-free.app",
		});
		expect(
			resolveWebAuthnRequestContext({
				requestOrigin: "http://127.0.0.1:3000",
			}),
		).toEqual({ rpID: "127.0.0.1", origin: "http://127.0.0.1:3000" });
	});

	it("keeps an explicitly configured relying party ID", () => {
		expect(
			resolveWebAuthnRequestContext({
				configuredRpID: "aether-mailer.example.com",
				requestOrigin: "https://aether-mailer.example.com",
			}),
		).toEqual({
			rpID: "aether-mailer.example.com",
			origin: "https://aether-mailer.example.com",
		});
	});

	it("accepts a pinned relying party that covers a subdomain", () => {
		expect(
			resolveWebAuthnRequestContext({
				configuredRpID: "aether-mailer.example.com",
				requestOrigin: "https://app.aether-mailer.example.com",
			}),
		).toEqual({
			rpID: "aether-mailer.example.com",
			origin: "https://app.aether-mailer.example.com",
		});
	});

	it("rejects a pinned relying party that does not cover the origin", () => {
		expect(
			resolveWebAuthnRequestContext({
				configuredRpID: "aether-mailer.example.com",
				requestOrigin: "https://evil.example.net",
			}),
		).toBeNull();
	});

	it("rejects plain HTTP outside loopback", () => {
		expect(
			resolveWebAuthnRequestContext({
				requestOrigin: "http://aether-mailer.example.com",
			}),
		).toBeNull();
	});

	it("rejects a missing or malformed request origin", () => {
		expect(resolveWebAuthnRequestContext({})).toBeNull();
		expect(
			resolveWebAuthnRequestContext({ requestOrigin: "not a url" }),
		).toBeNull();
	});
});

describe("parseCredentialTransports", () => {
	it("splits the stored transport list", () => {
		expect(parseCredentialTransports("usb,nfc,hybrid")).toEqual([
			"usb",
			"nfc",
			"hybrid",
		]);
	});

	it("returns undefined when no transport was stored", () => {
		expect(parseCredentialTransports(null)).toBeUndefined();
		expect(parseCredentialTransports("")).toBeUndefined();
		expect(parseCredentialTransports(" , ,")).toBeUndefined();
	});
});

describe("toSecurityKeySummary", () => {
	it("exposes only display fields", () => {
		expect(
			toSecurityKeySummary({
				id: "key-1",
				userId: "user-1",
				name: "Bitwarden vault",
				credentialID: "credential-1",
				publicKey: "c2VjcmV0",
				counter: 4,
				deviceType: "multiDevice",
				backedUp: true,
				transports: "internal",
				createdAt: "2026-01-02T03:04:05.000Z",
				aaguid: null,
			}),
		).toEqual({
			id: "key-1",
			name: "Bitwarden vault",
			deviceType: "multiDevice",
			backedUp: true,
			createdAt: "2026-01-02T03:04:05.000Z",
			aaguid: null,
		});
	});
});
