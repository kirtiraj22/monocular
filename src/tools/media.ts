import { ToolError } from "../core/errors";
import type {
	OptionField,
	Options,
	RunContext,
	ToolDefinition,
} from "../core/types";
import type { ConvertRequest, Container } from "../engines/types";
import { outputName } from "../files/validate";
import { toEven } from "../shared/math";

const videoFiles = ["mp4", "mov", "webm", "mkv"];
const audioFiles = [...videoFiles, "mp3", "wav", "m4a", "ogg", "aac", "flac"];
const format: OptionField = {
	key: "format",
	label: "Output format",
	type: "select",
	default: "mp4",
	choices: ["mp4", "webm"],
};
const range: OptionField[] = [
	{
		key: "start",
		label: "Start (seconds)",
		type: "number",
		default: 0,
		min: 0,
	},
	{
		key: "end",
		label: "End (seconds, 0 = end of file)",
		type: "number",
		default: 0,
		min: 0,
	},
];

type Request = Omit<ConvertRequest, "source">;
type Build = (
	options: Options,
	file: File,
	context: RunContext,
) => Request | Promise<Request>;

async function trimOf(options: Options, file: File, { media }: RunContext) {
	const { duration } = await media.probe(file);
	const start = Number(options.start);
	const end = Math.min(Number(options.end) || duration, duration);
	if (start >= end)
		throw new ToolError("invalid-options", "Start must be before the end");
	return { start, end };
}

function mediaTool(
	id: string,
	name: string,
	category: "video" | "audio",
	description: string,
	fields: OptionField[],
	build: Build,
): ToolDefinition {
	const video = category === "video";
	return {
		id,
		name,
		category,
		description,
		fields,
		input: { mode: "each", extensions: video ? videoFiles : audioFiles },
		outputTypes: video ? ["video/mp4", "video/webm"] : ["audio/wav"],
		requires: video ? ["video-decode", "video-encode"] : [],
		execution: "worker",
		load:
			async () =>
			async ([file], options, context) => {
				const request = await build(options, file!, context);
				const blob = await context.media.convert(
					{ ...request, source: file! },
					context,
				);
				return {
					files: [
						{
							name: outputName(file!.name, id, request.container),
							blob,
						},
					],
					data: { inputBytes: file!.size, outputBytes: blob.size },
				};
			},
	};
}

const container = (options: Options) => options.format as Container;

export const videoTrimmer = mediaTool(
	"video-trim",
	"Video trimmer",
	"video",
	"Cut a section from a video",
	[...range, format],
	async (options, file, context) => ({
		container: container(options),
		trim: await trimOf(options, file, context),
	}),
);

export const videoCompressor = mediaTool(
	"video-compress",
	"Video compressor",
	"video",
	"Re-encode at a lower bitrate",
	[
		{
			key: "videoKbps",
			label: "Video bitrate (kbps)",
			type: "number",
			default: 2000,
			min: 100,
		},
		{
			key: "audioKbps",
			label: "Audio bitrate (kbps)",
			type: "number",
			default: 128,
			min: 32,
			max: 320,
		},
		format,
	],
	(options) => ({
		container: container(options),
		video: { bitrate: Number(options.videoKbps) * 1000 },
		audio: { bitrate: Number(options.audioKbps) * 1000 },
	}),
);

export const videoResizer = mediaTool(
	"video-resize",
	"Video resizer",
	"video",
	"Scale to a new width, keeping the aspect ratio",
	[
		{
			key: "width",
			label: "Width (pixels)",
			type: "number",
			default: 1280,
			min: 16,
			max: 3840,
		},
		format,
	],
	(options) => ({
		container: container(options),
		video: { width: toEven(Number(options.width)) },
	}),
);

export const audioExtractor = mediaTool(
	"to-wav",
	"Convert to WAV",
	"audio",
	"Extract audio from video or convert audio",
	[],
	() => ({ container: "wav" }),
);

export const audioTrimmer = mediaTool(
	"audio-trim",
	"Audio trimmer",
	"audio",
	"Cut a section and save as WAV",
	range,
	async (options, file, context) => ({
		container: "wav",
		trim: await trimOf(options, file, context),
	}),
);

export const metadata: ToolDefinition = {
	id: "metadata",
	name: "Metadata inspector",
	category: "video",
	description: "Duration, codecs, resolution and audio details",
	input: { mode: "each", extensions: audioFiles },
	outputTypes: ["application/json"],
	fields: [],
	requires: [],
	execution: "worker",
	load:
		async () =>
		async ([file], _, { media }) => ({
			files: [],
			data: await media.probe(file!),
		}),
};
