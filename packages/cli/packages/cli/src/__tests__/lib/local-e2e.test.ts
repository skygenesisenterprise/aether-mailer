import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInTempDir } from "@aether-mailer/workers-utils/test-helpers";
import { Miniflare } from "miniflare";
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vite-plus/test";
import { runCf } from "../helpers/run-cf.js";

describe("cf --local end to end", () => {
	runInTempDir();

	let out: ReturnType<typeof vi.spyOn>;
	let log: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		out = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
		log = vi.spyOn(console, "log").mockImplementation(() => {});
	});

	afterEach(() => {
		out.mockRestore();
		log.mockRestore();
	});

	it("writes and reads persisted KV data through a real local runtime", async () => {
		const env = { AETHER_MAILER_API_TOKEN: undefined };
		const local = ["--local", "--persist-to", "state"];

		await runCf(
			[
				"kv",
				"keys",
				"put",
				"greeting",
				"--namespace-id",
				"e2e-namespace",
				"--body",
				"hello",
				...local,
			],
			env
		);

		log.mockClear();
		await runCf(
			["kv", "keys", "list", "--namespace-id", "e2e-namespace", ...local],
			env
		);

		const listed = JSON.parse(String(log.mock.calls[0]?.[0])) as unknown;
		const items =
			Array.isArray(listed) || listed === null || typeof listed !== "object"
				? listed
				: "data" in listed
					? listed.data
					: undefined;
		expect(items).toEqual([{ name: "greeting" }]);

		out.mockClear();
		await runCf(
			[
				"kv",
				"keys",
				"get",
				"greeting",
				"--namespace-id",
				"e2e-namespace",
				"--text",
				...local,
			],
			env
		);

		expect(
			out.mock.calls.map((call: unknown[]) => String(call[0])).join("")
		).toBe("hello");
	}, 60_000);

	it.each([false, true])(
		"shares KV with a live Miniflare storage owner (canonical override: %s)",
		async (override) => {
			vi.stubEnv(
				"AETHER_MAILER_DEV_REGISTRY_PATH",
				override ? "shared registry" : undefined
			);
			vi.stubEnv("AETHER_MAILER_REGISTRY_PATH", "legacy cf registry");
			vi.stubEnv("WRANGLER_REGISTRY_PATH", "legacy wrangler registry");
			vi.stubEnv("MINIFLARE_REGISTRY_PATH", "legacy miniflare registry");
			const peer = new Miniflare({
				cf: false,
				resourcePersistencePath: resolve("state", "v3"),
				isolatedResourcePersistencePath: resolve("peer-isolated"),
				unsafeEnableSharedStorage: true,
				workers: [
					{
						config: {
							name: "registry-peer",
							compatibilityDate: "2026-08-15",
							manifest: {
								mainModule: "index.mjs",
								modules: {
									"index.mjs": {
										type: "esm",
										contents: `export default {
									async fetch(request, env) {
										if (request.method === "PUT") {
											await env.KV.put("greeting", await request.text());
											return new Response(null, { status: 204 });
										}
										return new Response(await env.KV.get("greeting"));
									}
								};`,
									},
								},
							},
							env: { KV: { type: "kv", id: "e2e-namespace" } },
						},
					},
				],
			});
			try {
				await peer.dispatchFetch("http://localhost/", {
					method: "PUT",
					body: "from peer",
				});

				const local = ["--local", "--persist-to", "state"];
				await runCf(
					[
						"kv",
						"keys",
						"get",
						"greeting",
						"--namespace-id",
						"e2e-namespace",
						"--text",
						...local,
					],
					{ AETHER_MAILER_API_TOKEN: undefined }
				);
				expect(
					out.mock.calls.map((call: unknown[]) => String(call[0])).join("")
				).toBe("from peer");

				await runCf(
					[
						"kv",
						"keys",
						"put",
						"greeting",
						"--namespace-id",
						"e2e-namespace",
						"--body",
						"from cf",
						...local,
					],
					{ AETHER_MAILER_API_TOKEN: undefined }
				);
				expect(
					await (await peer.dispatchFetch("http://localhost/")).text()
				).toBe("from cf");
			} finally {
				await peer.dispose();
			}
		},
		60_000
	);

	it("applies and lists persisted D1 migrations without credentials", async () => {
		const databaseId = "38a2e1b9-3a45-4f6e-9d0c-8b7a6c5d4e3f";
		mkdirSync("migrations");
		writeFileSync(
			"migrations/0001_users.sql",
			"CREATE TABLE users (id INTEGER PRIMARY KEY);"
		);
		const env = { AETHER_MAILER_API_TOKEN: undefined };
		const local = ["--local", "--persist-to", "state"];

		const applied = await runCf(
			["d1", "migrations", "apply", databaseId, ...local],
			env
		);
		expect(applied.exitCode).toBe(0);

		log.mockClear();
		const listed = await runCf(
			["d1", "migrations", "list", databaseId, ...local],
			env
		);

		expect(listed.exitCode).toBe(0);
		expect(
			JSON.parse(
				log.mock.calls.map((call: unknown[]) => String(call[0])).join("\n")
			)
		).toEqual([]);
	}, 60_000);

	it("explains how to retry commands without a local implementation", async () => {
		await expect(
			runCf(["zones", "list", "--local", "--persist-to", "state"], {
				AETHER_MAILER_API_TOKEN: undefined,
			})
		).rejects.toThrow(
			/no local equivalent.*re-run without --local.*GET \/zones/i
		);
	}, 60_000);

	it("rejects a persistence path that is not a directory", async () => {
		mkdirSync("state", { recursive: true });
		writeFileSync("state/v3", "not a directory");

		await expect(
			runCf(
				[
					"kv",
					"keys",
					"list",
					"--namespace-id",
					"e2e-namespace",
					"--local",
					"--persist-to",
					"state",
				],
				{ AETHER_MAILER_API_TOKEN: undefined }
			)
		).rejects.toThrow(/local persistence path must be a directory/i);
	}, 60_000);

	it("defaults to the project state directory next to aether-mailer.config.ts", async () => {
		writeFileSync("aether-mailer.config.ts", "export default {};");
		const env = { AETHER_MAILER_API_TOKEN: undefined };

		await runCf(
			[
				"kv",
				"keys",
				"put",
				"greeting",
				"--namespace-id",
				"e2e-namespace",
				"--body",
				"hello",
				"--local",
			],
			env
		);

		out.mockClear();
		await runCf(
			[
				"kv",
				"keys",
				"get",
				"greeting",
				"--namespace-id",
				"e2e-namespace",
				"--text",
				"--local",
				"--persist-to",
				".aether-mailer/state",
			],
			env
		);

		expect(
			out.mock.calls.map((call: unknown[]) => String(call[0])).join("")
		).toBe("hello");
	}, 60_000);

	it("lets --persist-to override the project state directory", async () => {
		writeFileSync("aether-mailer.config.ts", "export default {};");

		await runCf(
			[
				"kv",
				"keys",
				"put",
				"greeting",
				"--namespace-id",
				"e2e-namespace",
				"--body",
				"hello",
				"--local",
				"--persist-to",
				"state",
			],
			{ AETHER_MAILER_API_TOKEN: undefined }
		);

		expect(existsSync("state/v3")).toBe(true);
		expect(existsSync(".aether-mailer/state")).toBe(false);
	}, 60_000);

	it("requires --persist-to outside a project", async () => {
		await expect(
			runCf(
				["kv", "keys", "list", "--namespace-id", "e2e-namespace", "--local"],
				{ AETHER_MAILER_API_TOKEN: undefined }
			)
		).rejects.toThrow(/no aether-mailer\.config\.ts found.*--persist-to/i);
	}, 60_000);
});
