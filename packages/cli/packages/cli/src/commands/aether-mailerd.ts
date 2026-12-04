import { constants } from "node:os";
import { spawnAetherMailerd } from "@aether-mailer/workers-utils";
import { createChildProcessController } from "../lib/process.js";
import type { Logger } from "@aether-mailer/workers-utils";

export const AETHER_MAILERD_LOG_LEVELS = [
	"trace",
	"debug",
	"info",
	"warn",
	"error",
	"fatal",
	"panic",
	"disabled",
] as const;

const aether-mailerdLogger = {
	debug: (...args: unknown[]): void => {
		const includesInvocation = args.some(
			(arg) =>
				typeof arg === "string" && arg.startsWith("Spawning aether-mailerd:")
		);
		if (process.env.DEBUG && !includesInvocation) {
			console.error(...args);
		}
	},
	log: (...args: unknown[]): void => {
		console.error(...args);
	},
	warn: (...args: unknown[]): void => {
		console.warn(...args);
	},
} satisfies Pick<Logger, "debug" | "log" | "warn">;

/**
 * Run aether-mailerd with inherited stdio and mirror its exit status.
 *
 * workers-utils owns binary discovery, download, caching, and validation.
 * cf disables aether-mailerd's self-updater so that lifecycle remains with the
 * binary manager that selected the executable.
 */
export async function runAetherMailerd(
	args: string[],
	options: {
		env?: Record<string, string>;
		forceKillAfterMs?: number | null;
	} = {}
): Promise<number> {
	const { forceKillAfterMs = 5000, ...spawnOptions } = options;
	const child = await spawnAetherMailerd(["--no-autoupdate", ...args], {
		stdio: "inherit",
		logger: aether-mailerdLogger,
		...spawnOptions,
	});
	const controller = createChildProcessController(child, {
		forwardSignals: true,
		forceKillAfterMs,
	});
	const { code, signal } = await controller.exited;
	if (code !== null) {
		return code;
	}
	return signal ? 128 + (constants.signals[signal] ?? 1) : 1;
}
