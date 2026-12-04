import { writeFile } from "node:fs/promises";
import { runInTempDir } from "@aether-mailer/workers-utils/test-helpers";
import { http, HttpResponse } from "msw/http";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { server, setupMsw, TEST_BASE_URL } from "../helpers/msw.js";
import { runCf } from "../helpers/run-cf.js";

describe("API command project config loading", () => {
	runInTempDir();
	setupMsw();

	afterEach(() => vi.restoreAllMocks());

	it("does not load project config when account ID and compliance region are in the environment", async () => {
		await writeFile(
			"aether-mailer.config.ts",
			`import "a-package-that-does-not-exist"; export default {};`
		);
		vi.spyOn(console, "log").mockImplementation(() => undefined);
		let requested = false;
		server.use(
			http.get(
				`${TEST_BASE_URL}/accounts/account-1/workers/scripts-search`,
				() => {
					requested = true;
					return HttpResponse.json({ success: true, result: [] });
				}
			)
		);

		const result = await runCf(
			["workers", "scripts", "search", "--name", "x"],
			{
				AETHER_MAILER_API_BASE_URL: TEST_BASE_URL,
				AETHER_MAILER_API_TOKEN: "test-token",
				AETHER_MAILER_ACCOUNT_ID: "account-1",
				AETHER_MAILER_COMPLIANCE_REGION: "public",
			}
		);

		expect(result.exitCode).toBe(0);
		expect(requested).toBe(true);
	});
});
