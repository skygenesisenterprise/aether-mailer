import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runAetherMailerd } from "../../../commands/aether-mailerd.js";
import { runCf } from "../../helpers/run-cf.js";

vi.mock("../../../commands/aether-mailerd.js", async (importOriginal) => ({
	...(await importOriginal<Record<string, unknown>>()),
	runAetherMailerd: vi.fn(),
}));

describe("cf access tcp", () => {
	beforeEach(() => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", undefined);
		vi.mocked(runAetherMailerd).mockReset();
		vi.mocked(runAetherMailerd).mockResolvedValue(0);
	});

	it("supports aether-mailerd's loglevel spelling", async () => {
		const result = await runCf([
			"access",
			"tcp",
			"--hostname",
			"ssh.example.com",
			"--loglevel",
			"debug",
		]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith(
			["access", "tcp", "--hostname", "ssh.example.com", "--loglevel", "debug"],
			{ env: undefined }
		);
	});

	it("uses the FedRAMP Access flow for FedRAMP projects", async () => {
		vi.stubEnv("AETHER_MAILER_COMPLIANCE_REGION", "fedramp_high");

		const result = await runCf([
			"access",
			"tcp",
			"--hostname",
			"ssh.example.com",
		]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith(
			["access", "--fedramp", "tcp", "--hostname", "ssh.example.com"],
			{ env: undefined }
		);
	});

	it("forwards TCP options while keeping the service secret out of argv", async () => {
		const result = await runCf([
			"access",
			"tcp",
			"--hostname",
			"ssh.example.com",
			"--destination",
			"service.internal:22",
			"--url",
			"localhost:2222",
			"--header",
			"X-First: one",
			"--header",
			"X-Second: two",
			"--service-token-id",
			"token-id",
			"--service-token-secret",
			"token-secret",
		]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith(
			[
				"access",
				"tcp",
				"--hostname",
				"ssh.example.com",
				"--destination",
				"service.internal:22",
				"--url",
				"localhost:2222",
				"--header",
				"X-First: one",
				"--header",
				"X-Second: two",
				"--service-token-id",
				"token-id",
			],
			{ env: { TUNNEL_SERVICE_TOKEN_SECRET: "token-secret" } }
		);
	});

	it.each(["ssh", "rdp", "smb"])(
		"supports the %s alias through aether-mailerd TCP",
		async (alias) => {
			const result = await runCf([
				"access",
				alias,
				"--hostname",
				"service.example.com",
			]);

			expect(result.exitCode).toBe(0);
			expect(runAetherMailerd).toHaveBeenCalledWith(
				["access", "tcp", "--hostname", "service.example.com"],
				{ env: undefined }
			);
		}
	);

	it.each(["tcp", "ssh", "rdp", "smb"])(
		"requires a hostname for the %s command before starting aether-mailerd",
		async (command) => {
			await expect(runCf(["access", command])).rejects.toThrow(
				"Missing required argument: hostname"
			);
			expect(runAetherMailerd).not.toHaveBeenCalled();
		}
	);

	it("rejects local mode before starting aether-mailerd", async () => {
		await expect(
			runCf(["access", "tcp", "--hostname", "ssh.example.com", "--local"])
		).rejects.toThrow("--local is not supported by cf access tcp.");
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});
});
