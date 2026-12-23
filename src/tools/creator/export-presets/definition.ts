import type { ToolDefinition } from "../../../core/types";

export const exportPresets: ToolDefinition = {
	id: "export-presets",
	name: "Export presets",
	category: "creator",
	description: "Suggested settings for vertical video",
	input: { mode: "none", extensions: [] },
	outputTypes: ["application/json"],
	fields: [
		{
			key: "platform",
			label: "Platform",
			type: "select",
			default: "reels",
			choices: ["reels", "shorts", "tiktok"],
		},
	],
	requires: [],
	execution: "main",
	load: () => import("./run").then((module) => module.run),
};
