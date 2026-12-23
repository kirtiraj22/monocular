import { ToolError } from "../core/errors";
import type {
	OptionField,
	Options,
	RunContext,
	ToolDefinition,
} from "../core/types";
import type { EditRequest } from "../engines/types";
import { outputName } from "../files/validate";
import { toEven } from "../shared/math";

const input = {
	mode: "each",
	extensions: ["mp4", "m4v", "mov", "webm", "mkv"],
} as const;
const format: OptionField = {
	key: "format",
	label: "Output format",
	type: "select",
	default: "mp4",
	choices: ["mp4", "webm"],
};
const number = (
	key: string,
	label: string,
	value: number,
	min: number,
	max?: number,
): OptionField => ({ key, label, type: "number", default: value, min, max });

async function videoOf(file: File, { media }: RunContext) {
	const info = await media.probe(file);
	if (!info.video)
		throw new ToolError("invalid-input", "This file has no video track");
	return { ...info.video, duration: info.duration };
}

async function exportEdit(
	file: File,
	suffix: string,
	options: Options,
	context: RunContext,
	change: Pick<EditRequest, "crop" | "speed">,
) {
	const container = options.format as EditRequest["container"];
	const blob = await context.media.edit(
		{ source: file, container, ...change },
		context,
	);
	return {
		files: [{ name: outputName(file.name, suffix, container), blob }],
	};
}

const editor = {
	input,
	category: "video",
	outputTypes: ["video/mp4", "video/webm"],
	requires: ["video-decode", "video-encode"],
	execution: "worker",
} as const;

export const cropper: ToolDefinition = {
	...editor,
	id: "crop",
	name: "Video cropper",
	description: "Keep a rectangle of the picture",
	fields: [
		number("width", "Crop width", 640, 16),
		number("height", "Crop height", 360, 16),
		number("left", "Left position", 0, 0),
		number("top", "Top position", 0, 0),
		format,
	],
	load:
		async () =>
		async ([file], options, context) => {
			const source = await videoOf(file!, context);
			const crop = {
				left: Math.round(Number(options.left)),
				top: Math.round(Number(options.top)),
				width: toEven(Number(options.width)),
				height: toEven(Number(options.height)),
			};
			if (
				crop.left + crop.width > source.width ||
				crop.top + crop.height > source.height
			)
				throw new ToolError(
					"invalid-options",
					`The crop area must fit inside ${source.width}x${source.height}`,
				);
			return exportEdit(file!, "cropped", options, context, { crop });
		},
};

export const speedChanger: ToolDefinition = {
	...editor,
	id: "speed",
	name: "Video speed changer",
	description: "Speed up or slow down (audio pitch changes too)",
	fields: [number("speed", "Speed (0.25 to 4)", 1.5, 0.25, 4), format],
	load:
		async () =>
		async ([file], options, context) =>
			exportEdit(file!, "speed", options, context, {
				speed: Number(options.speed),
			}),
};

export const gifConverter: ToolDefinition = {
	id: "gif",
	name: "Video to GIF",
	category: "video",
	description: "Make a GIF from up to 300 frames",
	input,
	outputTypes: ["image/gif"],
	requires: ["video-decode", "offscreen-canvas"],
	execution: "worker",
	fields: [
		number("start", "Start (seconds)", 0, 0),
		number("duration", "Duration (seconds)", 3, 0.1, 15),
		number("fps", "FPS", 10, 1, 30),
		number("width", "Width", 480, 16, 800),
		number("height", "Height (0 = auto)", 0, 0, 800),
	],
	load:
		async () =>
		async ([file], options, context) => {
			const source = await videoOf(file!, context);
			const start = Number(options.start);
			const fps = Number(options.fps);
			if (start >= source.duration)
				throw new ToolError(
					"invalid-options",
					"Start is past the end of the video",
				);
			const count = Math.max(
				1,
				Math.round(
					Math.min(
						Number(options.duration),
						source.duration - start,
					) * fps,
				),
			);
			const width = Math.round(Number(options.width));
			const height =
				Math.round(Number(options.height)) ||
				Math.max(1, Math.round((width * source.height) / source.width));
			if (count > 300 || height > 800)
				throw new ToolError(
					"invalid-options",
					"Use at most 300 frames and 800 pixels per side",
				);
			const timestamps = Array.from(
				{ length: count },
				(_, i) => start + i / fps,
			);
			const blob = await context.media.renderGif(
				{ source: file!, timestamps, fps, width, height },
				context,
			);
			return {
				files: [{ name: outputName(file!.name, "clip", "gif"), blob }],
			};
		},
};
