import type { ToolDefinition } from "../../../core/types";

export const aspectRatio: ToolDefinition = {
	id: "aspect-ratio",
	name: "Aspect ratio calculator",
	category: "creator",
	description: "Find a ratio and scale dimensions",
	input: { mode: "none", extensions: [] },
	outputTypes: ["application/json"],
	fields: [
		{ key: "width", label: "Width", type: "number", default: 1920, min: 1 },
		{
			key: "height",
			label: "Height",
			type: "number",
			default: 1080,
			min: 1,
		},
		{
			key: "targetWidth",
			label: "Target width",
			type: "number",
			default: 1280,
			min: 1,
		},
	],
	requires: [],
	execution: "main",
	validate: ({ width, height }) =>
		Number.isInteger(width) && Number.isInteger(height)
			? undefined
			: "Width and height must be whole numbers",
	load: () => import("./run").then((module) => module.run),
};
