import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runAetherMailerd } from "../../../commands/aether-mailerd.js";
import { runCf } from "../../helpers/run-cf.js";

vi.mock("../../../commands/aether-mailerd.js", async (importOriginal) => ({
	...(await importOriginal<Record<string, unknown>>()),
	runAetherMailerd: vi.fn(),
}));

describe("cf access token", () => {
	beforeEach(() => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", undefined);
		vi.mocked(runAetherMailerd).mockReset();
		vi.mocked(runAetherMailerd).mockResolvedValue(0);
	});

	it("prints a token through aether-mailerd", async () => {
		const result = await runCf(["access", "token", "https://app.example.com"]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"access",
			"token",
			"https://app.example.com",
		]);
	});

	it("requires an application URL", async () => {
		await expect(runCf(["access", "token"])).rejects.toThrow(
			"Not enough non-option arguments"
		);
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});

	it("uses the FedRAMP Access flow from the compliance context", async () => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", "fedramp_high");

		const result = await runCf(["access", "token", "https://app.example.com"]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"access",
			"--fedramp",
			"token",
			"https://app.example.com",
		]);
	});

	it("rejects local mode before starting aether-mailerd", async () => {
		await expect(
			runCf(["access", "token", "https://app.example.com", "--local"])
		).rejects.toThrow("--local is not supported by cf access token.");
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});
});
