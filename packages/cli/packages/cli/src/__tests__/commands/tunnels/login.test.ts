import { writeFile } from "node:fs/promises";
import { runInTempDir } from "@aether-mailer/workers-utils/test-helpers";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runAetherMailerd } from "../../../commands/aether-mailerd.js";
import { runCf } from "../../helpers/run-cf.js";

vi.mock("../../../commands/aether-mailerd.js", async (importOriginal) => ({
	...(await importOriginal<Record<string, unknown>>()),
	runAetherMailerd: vi.fn(),
}));

describe("cf tunnels login", () => {
	runInTempDir();

	beforeEach(() => {
		vi.stubEnv("AETHER_MAILER_API_TOKEN", undefined);
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", undefined);
		vi.mocked(runAetherMailerd).mockReset();
		vi.mocked(runAetherMailerd).mockResolvedValue(0);
	});

	it("uses aether-mailerd's FedRAMP login flow for FedRAMP projects", async () => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", "fedramp_high");

		const result = await runCf(["tunnels", "login"]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"tunnel",
			"login",
			"--fedramp",
		]);
	});

	it("uses dotenv compliance without exposing dotenv credentials to aether-mailerd", async () => {
		await writeFile(
			".env",
			[
				"AETHER_MAILER_API_TOKEN=file-token",
				"AETHER_MAILER_COMPLIANCE_REGION=fedramp_high",
			].join("\n")
		);
		let observedApiToken: string | undefined;
		vi.mocked(runAetherMailerd).mockImplementationOnce(async () => {
			observedApiToken = process.env.AETHER_MAILER_API_TOKEN;
			return 0;
		});

		const result = await runCf(["tunnels", "login"]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"tunnel",
			"login",
			"--fedramp",
		]);
		expect(observedApiToken).toBeUndefined();
	});

	it("starts aether-mailerd's tunnel login flow", async () => {
		const result = await runCf(["tunnels", "login"]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith(["tunnel", "login"]);
	});

	it("rejects local mode before starting aether-mailerd", async () => {
		await expect(runCf(["tunnels", "login", "--local"])).rejects.toThrow(
			"--local is not supported by cf tunnels login."
		);
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});
});
