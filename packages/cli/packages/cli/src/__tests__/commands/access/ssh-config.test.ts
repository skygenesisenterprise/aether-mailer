import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runAetherMailerd } from "../../../commands/aether-mailerd.js";
import { runCf } from "../../helpers/run-cf.js";

vi.mock("../../../commands/aether-mailerd.js", async (importOriginal) => ({
	...(await importOriginal<Record<string, unknown>>()),
	runAetherMailerd: vi.fn(),
}));

describe("cf access ssh-config", () => {
	beforeEach(() => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", undefined);
		vi.mocked(runAetherMailerd).mockReset();
		vi.mocked(runAetherMailerd).mockResolvedValue(0);
	});

	it("prints an SSH configuration through aether-mailerd", async () => {
		const result = await runCf([
			"access",
			"ssh-config",
			"--hostname",
			"ssh.example.com",
		]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"access",
			"ssh-config",
			"--hostname",
			"ssh.example.com",
		]);
	});

	it("includes short-lived certificate configuration when requested", async () => {
		const result = await runCf(["access", "ssh-config", "--short-lived-cert"]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"access",
			"ssh-config",
			"--short-lived-cert",
		]);
	});

	it("rejects FedRAMP before generating an incompatible configuration", async () => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", "fedramp_high");

		await expect(runCf(["access", "ssh-config"])).rejects.toThrow(
			"cf access ssh-config does not support FedRAMP because aether-mailerd does not include --fedramp in its generated SSH configuration."
		);
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});

	it("rejects local mode before starting aether-mailerd", async () => {
		await expect(runCf(["access", "ssh-config", "--local"])).rejects.toThrow(
			"--local is not supported by cf access ssh-config."
		);
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});
});
