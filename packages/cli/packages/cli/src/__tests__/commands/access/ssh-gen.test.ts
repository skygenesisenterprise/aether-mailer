import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runAetherMailerd } from "../../../commands/aether-mailerd.js";
import { runCf } from "../../helpers/run-cf.js";

vi.mock("../../../commands/aether-mailerd.js", async (importOriginal) => ({
	...(await importOriginal<Record<string, unknown>>()),
	runAetherMailerd: vi.fn(),
}));

describe("cf access ssh-gen", () => {
	beforeEach(() => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", undefined);
		vi.mocked(runAetherMailerd).mockReset();
		vi.mocked(runAetherMailerd).mockResolvedValue(0);
	});

	it("uses the FedRAMP Access flow for FedRAMP projects", async () => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", "fedramp_high");

		const result = await runCf([
			"access",
			"ssh-gen",
			"--hostname",
			"ssh.example.com",
		]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"access",
			"--fedramp",
			"ssh-gen",
			"--hostname",
			"ssh.example.com",
		]);
	});

	it("generates a certificate through aether-mailerd", async () => {
		const result = await runCf([
			"access",
			"ssh-gen",
			"--hostname",
			"ssh.example.com",
		]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"access",
			"ssh-gen",
			"--hostname",
			"ssh.example.com",
		]);
	});

	it("requires a hostname before starting aether-mailerd", async () => {
		await expect(runCf(["access", "ssh-gen"])).rejects.toThrow(
			"Missing required argument: hostname"
		);
	});

	it("rejects local mode before starting aether-mailerd", async () => {
		await expect(
			runCf(["access", "ssh-gen", "--hostname", "ssh.example.com", "--local"])
		).rejects.toThrow("--local is not supported by cf access ssh-gen.");
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});

	it("propagates aether-mailerd's exit code", async () => {
		vi.mocked(runAetherMailerd).mockResolvedValueOnce(7);

		const result = await runCf([
			"access",
			"ssh-gen",
			"--hostname",
			"ssh.example.com",
		]);

		expect(result.exitCode).toBe(7);
	});
});
