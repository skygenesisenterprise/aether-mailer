import { addAetherMailerNetworkToService } from "@aether-mailer/server";
import { describe, expect, it } from "vitest";

describe("addAetherMailerNetworkToService", () => {
	it("should add network to an empty array", () => {
		const result = addAetherMailerNetworkToService([]);
		expect(result).toEqual(["aether-mailer-network", "default"]);
	});

	it("should not add duplicate network to an array", () => {
		const result = addAetherMailerNetworkToService(["aether-mailer-network"]);
		expect(result).toEqual(["aether-mailer-network", "default"]);
	});

	it("should add network to an existing array with other networks", () => {
		const result = addAetherMailerNetworkToService(["other-network"]);
		expect(result).toEqual(["other-network", "aether-mailer-network", "default"]);
	});

	it("should add network to an object if networks is an object", () => {
		const result = addAetherMailerNetworkToService({ "other-network": {} });
		expect(result).toEqual({
			"other-network": {},
			"aether-mailer-network": {},
			default: {},
		});
	});

	it("should not duplicate default network when already present", () => {
		const result = addAetherMailerNetworkToService(["default", "aether-mailer-network"]);
		expect(result).toEqual(["default", "aether-mailer-network"]);
	});
});
