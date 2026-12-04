import {
	buildGatewayErrorsEnv,
	getGatewayErrorsImage,
} from "@aether-mailer/server";
import { describe, expect, test } from "vitest";

const dockerWithImage = (image: string) =>
	({
		getContainer: () => ({
			inspect: async () => ({ Config: { Image: image } }),
		}),
	}) as unknown as Parameters<typeof getGatewayErrorsImage>[0];

describe("buildGatewayErrorsEnv", () => {
	test("passes the validated page configuration to the sidecar", () => {
		const env = buildGatewayErrorsEnv({
			AETHER_MAILER_GATEWAY_BRAND_NAME: "Acme",
			AETHER_MAILER_GATEWAY_DOCS_URL: "https://docs.example.com",
			AETHER_MAILER_GATEWAY_STATUS_URL: "https://status.example.com",
			AETHER_MAILER_GATEWAY_SUPPORT_URL: "javascript:alert(1)",
			AETHER_MAILER_GATEWAY_LOCALE: "fr",
			IS_CLOUD: "true",
		});

		expect(env).toContain("AETHER_MAILER_GATEWAY_BRAND_NAME=Acme");
		expect(env).toContain(
			"AETHER_MAILER_GATEWAY_DOCS_URL=https://docs.example.com/",
		);
		expect(env).toContain(
			"AETHER_MAILER_GATEWAY_STATUS_URL=https://status.example.com/",
		);
		expect(env).toContain("AETHER_MAILER_GATEWAY_LOCALE=fr");
		expect(env).toContain("AETHER_MAILER_GATEWAY_PORT=8080");
		expect(env).toContain("IS_CLOUD=true");
		expect(env.some((value) => value.startsWith("AETHER_MAILER_GATEWAY_SUPPORT_URL="))).toBe(
			false,
		);
	});

	test("uses safe defaults when no overrides are present", () => {
		const env = buildGatewayErrorsEnv({});
		expect(env).toContain("AETHER_MAILER_GATEWAY_BRAND_NAME=AetherMailer");
		expect(env).toContain("AETHER_MAILER_GATEWAY_LOCALE=en");
		expect(env).toContain("IS_CLOUD=false");
	});
});

describe("getGatewayErrorsImage", () => {
	test("prefers the explicit sidecar image", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("ignored:latest"),
			undefined,
			{ AETHER_MAILER_GATEWAY_ERRORS_IMAGE: "node:24-alpine" },
		);
		expect(image).toBe("node:24-alpine");
	});

	test("reuses the running control-plane image", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("aether-mailer:local"),
			undefined,
			{},
		);
		expect(image).toBe("aether-mailer:local");
	});

	test("builds the image from AETHER_MAILER_IMAGE and AETHER_MAILER_VERSION", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("aether-mailer:local"),
			"server-1",
			{
				AETHER_MAILER_IMAGE: "ghcr.io/example/aether-mailer",
				AETHER_MAILER_VERSION: "v1.2.3",
			},
		);
		expect(image).toBe("ghcr.io/example/aether-mailer:v1.2.3");
	});

	test("does not append a tag to an image that already has one", async () => {
		const image = await getGatewayErrorsImage(
			dockerWithImage("aether-mailer:local"),
			"server-1",
			{ AETHER_MAILER_IMAGE: "ghcr.io/example/aether-mailer:canary" },
		);
		expect(image).toBe("ghcr.io/example/aether-mailer:canary");
	});
});
