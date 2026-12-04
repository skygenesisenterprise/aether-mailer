import { aether-mailer } from "@aether-mailer/vite-plugin";

export default {
	run: {
		tasks: {
			"task:check:type": {
				command: "tsrs --noEmit",
				dependsOn: [
					{ task: "task:build", from: ["dependencies", "devDependencies"] },
				],
				cache: false,
			},
		},
	},
	plugins: [
		aether-mailer({
			inspectorPort: false,
			persistState: false,
			types: { includeRuntime: false },
		}),
	],
};
