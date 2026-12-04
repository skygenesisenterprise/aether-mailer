import { addAetherMailerNetworkToRoot } from "@aether-mailer/server";
import { describe, expect, it } from "vitest";

describe("addAetherMailerNetworkToRoot", () => {
	it("should create network object if networks is undefined", () => {
		const result = addAetherMailerNetworkToRoot(undefined);
		expect(result).toEqual({ "aether-mailer-network": { external: true } });
	});

	it("should add network to an empty object", () => {
		const result = addAetherMailerNetworkToRoot({});
		expect(result).toEqual({ "aether-mailer-network": { external: true } });
	});

	it("should not modify existing network configuration", () => {
		const existing = { "aether-mailer-network": { external: false } };
		const result = addAetherMailerNetworkToRoot(existing);
		expect(result).toEqual({ "aether-mailer-network": { external: true } });
	});

	it("should add network alongside existing networks", () => {
		const existing = { "other-network": { external: true } };
		const result = addAetherMailerNetworkToRoot(existing);
		expect(result).toEqual({
			"other-network": { external: true },
			"aether-mailer-network": { external: true },
		});
	});
});
