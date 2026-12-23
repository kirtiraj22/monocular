import type { ToolDefinition } from "../../../core/types";

export const fileSize: ToolDefinition = {
	id: "file-size",
	name: "File size estimator",
	category: "creator",
	description: "Estimate export size from bitrates",
	input: { mode: "none", extensions: [] },
	outputTypes: ["application/json"],
	fields: [
		{
			key: "videoKbps",
			label: "Video bitrate (kbps)",
			type: "number",
			default: 8000,
			min: 0,
		},
		{
			key: "audioKbps",
			label: "Audio bitrate (kbps)",
			type: "number",
			default: 128,
			min: 0,
		},
		{
			key: "seconds",
			label: "Duration (seconds)",
			type: "number",
			default: 60,
			min: 0.1,
		},
	],
	requires: [],
	execution: "main",
	load: () => import("./run").then((module) => module.run),
};
