import { aether-mailer } from "@aether-mailer/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [
		aether-mailer({
			inspectorPort: false,
			persistState: false,
			types: { includeRuntime: false },
		}),
	],
});
