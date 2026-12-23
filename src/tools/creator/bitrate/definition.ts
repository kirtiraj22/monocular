import type { ToolDefinition } from "../../../core/types";

export const bitrate: ToolDefinition = {
	id: "bitrate",
	name: "Bitrate calculator",
	category: "creator",
	description: "Video bitrate needed to hit a file size",
	input: { mode: "none", extensions: [] },
	outputTypes: ["application/json"],
	fields: [
		{
			key: "sizeMb",
			label: "Target size (MB)",
			type: "number",
			default: 50,
			min: 0.1,
		},
		{
			key: "seconds",
			label: "Duration (seconds)",
			type: "number",
			default: 60,
			min: 0.1,
		},
		{
			key: "audioKbps",
			label: "Audio bitrate (kbps)",
			type: "number",
			default: 128,
			min: 0,
		},
	],
	requires: [],
	execution: "main",
	validate: ({ sizeMb, seconds, audioKbps }) =>
		(Number(sizeMb) * 8000) / Number(seconds) > Number(audioKbps)
			? undefined
			: "Target size is too small for this duration and audio bitrate",
	load: () => import("./run").then((module) => module.run),
};
