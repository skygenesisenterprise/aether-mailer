import { loadEnv } from "@aether-mailer/workers-utils/local-env";
import { DEPENDENCIES_INSTRUMENTATION_ENV_VAR } from "./dependencies-instrumentation.js";

interface AetherMailerDotEnvOptions {
	mode?: string;
	local?: boolean;
}

const AETHER_MAILER_DOTENV_VARIABLES = new Set([
	"AETHER_MAILER_ACCESS_CLIENT_ID",
	"AETHER_MAILER_ACCESS_CLIENT_SECRET",
	"AETHER_MAILER_ACCOUNT_ID",
	"AETHER_MAILER_API_TOKEN",
	"AETHER_MAILER_COMPLIANCE_REGION",
	DEPENDENCIES_INSTRUMENTATION_ENV_VAR,
	"AETHER_MAILER_ZONE_ID",
	// TODO: Remove once cf has a AETHER_MAILER_ replacement for selecting the
	// API environment.
	"WRANGLER_API_ENVIRONMENT",
]);

function isSupportedAetherMailerDotEnvVariable(name: string): boolean {
	return AETHER_MAILER_DOTENV_VARIABLES.has(name);
}

/**
 * Temporarily apply supported file-sourced values to process.env.
 *
 * Existing process values retain loadEnv's higher precedence. The returned
 * callback removes the file values added by this invocation.
 */
export async function applyAetherMailerDotEnv(
	options: AetherMailerDotEnvOptions = {}
): Promise<() => void> {
	if (options.local) {
		return () => {};
	}

	const loaded = await loadEnv(process.cwd(), options.mode);
	const applied: string[] = [];

	for (const [name, value] of Object.entries(loaded.values)) {
		if (
			!isSupportedAetherMailerDotEnvVariable(name) ||
			loaded.sources[name]?.type !== "file"
		) {
			continue;
		}
		process.env[name] = value;
		applied.push(name);
	}

	return () => {
		for (const name of applied) {
			delete process.env[name];
		}
	};
}

/** Run a callback with AetherMailer dotenv values applied. */
export async function withAetherMailerDotEnv<T>(
	options: AetherMailerDotEnvOptions,
	callback: () => T | Promise<T>
): Promise<T> {
	const restore = await applyAetherMailerDotEnv(options);
	try {
		return await callback();
	} finally {
		restore();
	}
}

// These commands either own dotenv loading, launch a child process that should
// not inherit the values, or apply them themselves after delegation.
const GLOBAL_DOTENV_EXCLUSIONS = new Set([
	"access curl",
	"access login",
	"access rdp",
	"access smb",
	"access ssh",
	"access ssh-config",
	"access ssh-gen",
	"access tcp",
	"access token",
	"build",
	"dev",
	"docs",
	"docs search",
	"init",
	"init workers",
	"migrate",
	"tunnels diag",
	"tunnels login",
	"tunnels quick-start",
	"tunnels ready",
	"tunnels tail",
	"workers check",
	"workers types",
	"deploy",
	"previews deploy",
	"tunnels run",
	"workers triggers deploy",
	"workers versions create",
]);

/** Whether cf may temporarily load local dotenv values for this command. */
export function shouldApplyAetherMailerDotEnv(
	command: string,
	isLocal: boolean
): boolean {
	return !isLocal && !GLOBAL_DOTENV_EXCLUSIONS.has(command);
}
