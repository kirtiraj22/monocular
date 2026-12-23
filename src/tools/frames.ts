import { ToolError } from "../core/errors";
import type {
	OptionField,
	Options,
	RunContext,
	ToolDefinition,
} from "../core/types";
import type { FrameRequest } from "../engines/types";
import { outputName } from "../files/validate";

const input = {
	mode: "each",
	extensions: ["mp4", "m4v", "mov", "webm", "mkv"],
} as const;
const imageFields: OptionField[] = [
	{
		key: "format",
		label: "Image format",
		type: "select",
		default: "jpeg",
		choices: ["jpeg", "png", "webp"],
	},
	{
		key: "width",
		label: "Width (0 = original)",
		type: "number",
		default: 0,
		min: 0,
		max: 7680,
	},
];

async function save(
	file: File,
	timestamps: number[],
	options: Options,
	context: RunContext,
) {
	const type = `image/${options.format}` as FrameRequest["type"];
	const width = Math.round(Number(options.width)) || undefined;
	const frames = await context.media.extractFrames(
		{ source: file, timestamps, type, width },
		context,
	);
	const extension =
		options.format === "jpeg" ? "jpg" : String(options.format);
	return {
		files: frames.map((frame, i) => ({
			name: outputName(
				file.name,
				`frame-${String(i + 1).padStart(4, "0")}`,
				extension,
			),
			blob: frame.blob,
		})),
		data: { times: frames.map((frame) => frame.time) },
	};
}

const shared = {
	input,
	outputTypes: ["image/jpeg", "image/png", "image/webp"],
	requires: ["video-decode", "offscreen-canvas"],
	execution: "worker",
} as const;

export const thumbnail: ToolDefinition = {
	...shared,
	id: "thumbnail",
	name: "Thumbnail generator",
	category: "video",
	description: "Save one frame as an image",
	fields: [
		{
			key: "time",
			label: "Timestamp (seconds)",
			type: "number",
			default: 0,
			min: 0,
		},
		...imageFields,
	],
	load:
		async () =>
		async ([file], options, context) => {
			const { duration } = await context.media.probe(file!);
			const time = Number(options.time);
			if (time >= duration)
				throw new ToolError(
					"invalid-options",
					`Timestamp must be under ${duration.toFixed(2)} seconds`,
				);
			return save(file!, [time], options, context);
		},
};

export const frameExtractor: ToolDefinition = {
	...shared,
	id: "frames",
	name: "Frame extractor",
	category: "video",
	description: "Save frames at a fixed interval (up to 300)",
	fields: [
		{
			key: "interval",
			label: "Every (seconds)",
			type: "number",
			default: 1,
			min: 0.01,
		},
		{
			key: "start",
			label: "Start (seconds)",
			type: "number",
			default: 0,
			min: 0,
		},
		{
			key: "end",
			label: "End (0 = end of file)",
			type: "number",
			default: 0,
			min: 0,
		},
		...imageFields,
	],
	load:
		async () =>
		async ([file], options, context) => {
			const { duration } = await context.media.probe(file!);
			const start = Number(options.start);
			const interval = Number(options.interval);
			const end = Math.min(Number(options.end) || duration, duration);
			if (start >= end)
				throw new ToolError(
					"invalid-options",
					"Start must be before the end",
				);
			const count = Math.ceil((end - start) / interval - 1e-6);
			if (count > 300)
				throw new ToolError(
					"invalid-options",
					`That is ${count} frames. Increase the interval or shorten the range (limit 300).`,
				);
			return save(
				file!,
				Array.from({ length: count }, (_, i) => start + i * interval),
				options,
				context,
			);
		},
};

export const fpsChecker: ToolDefinition = {
	id: "fps",
	name: "FPS checker",
	category: "creator",
	description: "Measure frame rate and detect variable frame rate",
	input,
	outputTypes: ["application/json"],
	fields: [],
	requires: [],
	execution: "worker",
	load:
		async () =>
		async ([file], _, context) => ({
			files: [],
			data: await context.media.frameRate(file!, context),
		}),
};
