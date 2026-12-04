import {
	mockConsoleMethods,
	runInTempDir,
	seed,
} from "@aether-mailer/workers-utils/test-helpers";
import { http, HttpResponse } from "msw/http";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { createMockDeployContext } from "../../helpers/mock-deploy-context.js";
import { createFetchResult, msw, setupMsw } from "../../helpers/msw.js";
import { runCf } from "../../helpers/run-cf.js";
import {
	ACCOUNT_ID,
	mockDefaultHandlers,
	mockWorkerUpload,
	seedBuildDelegate,
	buildOutputRootConfig,
	workerConfig,
} from "./helpers.js";

vi.mock("../../../lib/deploy-context.js", () => ({
	createDeployContext: (authToken: string) =>
		createMockDeployContext(authToken),
}));

describe("cf deploy — error handling", () => {
	setupMsw();
	runInTempDir();
	mockConsoleMethods();

	beforeEach(async () => {
		vi.stubEnv("AETHER_MAILER_API_TOKEN", "test-api-token");
		vi.stubEnv("AETHER_MAILER_ACCOUNT_ID", ACCOUNT_ID);
		mockDefaultHandlers();
		await seedBuildDelegate();
	});

	it("surfaces auth errors from the services check", async () => {
		// Override services check to return 401
		msw.use(
			http.get(
				"*/accounts/:accountId/workers/services/:scriptName",
				() =>
					HttpResponse.json(
						createFetchResult(null, false, [
							{ code: 10000, message: "Authentication error" },
						]),
						{ status: 401 }
					),
				{ once: true }
			)
		);
		mockWorkerUpload();

		await seed({
			".aether-mailer/output/v0/config.json": buildOutputRootConfig(),
			".aether-mailer/output/v0/workers/default/worker.config.json":
				workerConfig(),
			".aether-mailer/output/v0/workers/default/bundle/index.js":
				"export default { fetch() { return new Response('ok'); } }",
		});

		const previousExitCode = process.exitCode;
		try {
			process.exitCode = 2;
			await expect(runCf(["deploy"])).rejects.toThrow();
			expect(process.exitCode).toBe(2);
		} finally {
			process.exitCode = previousExitCode;
		}
	});

	it("fails when upload returns an API error", async () => {
		// Override upload to return an error
		msw.use(
			http.put(
				"*/accounts/:accountId/workers/scripts/:scriptName",
				() =>
					HttpResponse.json(
						createFetchResult(null, false, [
							{
								code: 10021,
								message: "Script too large",
							},
						]),
						{ status: 400 }
					),
				{ once: true }
			)
		);

		await seed({
			".aether-mailer/output/v0/config.json": buildOutputRootConfig(),
			".aether-mailer/output/v0/workers/default/worker.config.json":
				workerConfig(),
			".aether-mailer/output/v0/workers/default/bundle/index.js":
				"export default { fetch() { return new Response('ok'); } }",
		});

		await expect(runCf(["deploy"])).rejects.toThrow();
	});

	it("fails when no build output exists", async () => {
		// Don't seed any build output
		await expect(runCf(["deploy"])).rejects.toThrow(/No root config found/i);
	});
});
