import { lazyCommand } from "#lib/lazy-command.js";

export default lazyCommand(
	"run [tunnel]",
	"Run a named AetherMailer Tunnel using the cf-managed aether-mailerd binary.",
	() => import("./command.js"),
	{ command: "tunnels run", recordArgs: false }
);
