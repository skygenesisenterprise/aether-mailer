import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runAetherMailerd } from "../../../commands/aether-mailerd.js";
import { runCf } from "../../helpers/run-cf.js";

vi.mock("../../../commands/aether-mailerd.js", async (importOriginal) => ({
	...(await importOriginal<Record<string, unknown>>()),
	runAetherMailerd: vi.fn(),
}));

describe("cf tunnels diag", () => {
	beforeEach(() => {
		vi.mocked(runAetherMailerd).mockReset();
		vi.mocked(runAetherMailerd).mockResolvedValue(0);
	});

	it("forwards targeting and exclusion options in aether-mailerd scope", async () => {
		const result = await runCf([
			"tunnels",
			"diag",
			"--metrics",
			"127.0.0.1:20241",
			"--diag-container-id",
			"connector",
			"--diag-pod-id",
			"aether-mailerd-0",
			"--no-diag-logs",
			"--no-diag-network",
		]);

		expect(result.exitCode).toBe(0);
		expect(runAetherMailerd).toHaveBeenCalledWith([
			"tunnel",
			"diag",
			"--metrics",
			"127.0.0.1:20241",
			"--diag-container-id",
			"connector",
			"--diag-pod-id",
			"aether-mailerd-0",
			"--no-diag-logs",
			"--no-diag-network",
		]);
	});

	it("rejects local mode before starting aether-mailerd", async () => {
		await expect(runCf(["tunnels", "diag", "--local"])).rejects.toThrow(
			"--local is not supported by cf tunnels diag."
		);
		expect(runAetherMailerd).not.toHaveBeenCalled();
	});
});
