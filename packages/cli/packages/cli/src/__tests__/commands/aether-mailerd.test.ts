import { spawnAetherMailerd } from "@aether-mailer/workers-utils";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runAetherMailerd } from "../../commands/aether-mailerd.js";
import { createChildProcessController } from "../../lib/process.js";
import type { ChildProcess } from "node:child_process";

vi.mock("@aether-mailer/workers-utils", () => ({
	spawnAetherMailerd: vi.fn(),
}));

vi.mock("../../lib/process.js", () => ({
	createChildProcessController: vi.fn(),
}));

const child = {} as ChildProcess;

function arrangeExit(code: number | null, signal: NodeJS.Signals | null): void {
	vi.mocked(spawnAetherMailerd).mockResolvedValueOnce(child);
	vi.mocked(createChildProcessController).mockReturnValueOnce({
		exited: Promise.resolve({ code, signal }),
		terminationRequested: false,
		terminate: vi.fn(),
	});
}

describe("runAetherMailerd", () => {
	beforeEach(() => {
		vi.mocked(spawnAetherMailerd).mockReset();
		vi.mocked(createChildProcessController).mockReset();
	});

	it("spawns the managed binary and controls its lifecycle", async () => {
		arrangeExit(0, null);

		await expect(
			runAetherMailerd(["tunnel", "--url", "http://localhost:3000"], {
				env: { TUNNEL_TOKEN: "secret" },
				forceKillAfterMs: 123,
			})
		).resolves.toBe(0);

		expect(spawnAetherMailerd).toHaveBeenCalledWith(
			["--no-autoupdate", "tunnel", "--url", "http://localhost:3000"],
			expect.objectContaining({
				stdio: "inherit",
				env: { TUNNEL_TOKEN: "secret" },
			})
		);
		expect(createChildProcessController).toHaveBeenCalledWith(child, {
			forwardSignals: true,
			forceKillAfterMs: 123,
		});
	});

	it("does not log forwarded arguments that may contain credentials", async () => {
		vi.stubEnv("DEBUG", "1");
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		arrangeExit(0, null);

		await runAetherMailerd(["access", "curl", "--header", "secret"]);

		const options = vi.mocked(spawnAetherMailerd).mock.calls[0]?.[1];
		options?.logger?.debug(
			"Spawning aether-mailerd: aether-mailerd access curl --header secret"
		);
		options?.logger?.debug("Using cached aether-mailerd");
		expect(error).toHaveBeenCalledOnce();
		expect(error).toHaveBeenCalledWith("Using cached aether-mailerd");
		error.mockRestore();
	});

	it.each([
		[{ code: 23, signal: null }, 23],
		[{ code: null, signal: "SIGINT" }, 130],
		[{ code: null, signal: "SIGTERM" }, 143],
		[{ code: null, signal: null }, 1],
	] as const)("maps exit state $0 to status $1", async (exit, expected) => {
		arrangeExit(exit.code, exit.signal);

		await expect(runAetherMailerd([])).resolves.toBe(expected);
	});

	it("propagates process errors", async () => {
		vi.mocked(spawnAetherMailerd).mockResolvedValueOnce(child);
		vi.mocked(createChildProcessController).mockReturnValueOnce({
			exited: Promise.reject(new Error("spawn failed")),
			terminationRequested: false,
			terminate: vi.fn(),
		});

		await expect(runAetherMailerd([])).rejects.toThrow("spawn failed");
	});
});
