import type { OptionField, ToolDefinition } from "../core/types";
import type { AudioRequest } from "../engines/types";
import { outputName } from "../files/validate";

const videoFiles = ["mp4", "m4v", "mov", "webm", "mkv"];
const audioFiles = ["mp3", "wav", "m4a", "aac", "ogg", "opus", "flac"];
const bitrate: OptionField = {
	key: "kbps",
	label: "Bitrate (kbps)",
	type: "select",
	default: "192",
	choices: ["96", "128", "160", "192", "256", "320"],
};
const format: OptionField = {
	key: "format",
	label: "Output format",
	type: "select",
	default: "mp3",
	choices: ["mp3", "wav", "m4a", "ogg", "flac"],
};

function audioTool(
	id: string,
	name: string,
	description: string,
	extensions: string[],
	fields: OptionField[],
): ToolDefinition {
	return {
		id,
		name,
		description,
		fields,
		category: "audio",
		input: { mode: "each", extensions },
		outputTypes: [
			"audio/mpeg",
			"audio/wav",
			"audio/mp4",
			"audio/ogg",
			"audio/flac",
		],
		requires: [],
		execution: "worker",
		load:
			async () =>
			async ([file], options, context) => {
				const target = (options.format ??
					"mp3") as AudioRequest["format"];
				const blob = await context.media.convertAudio(
					{
						source: file!,
						format: target,
						bitrate: Number(options.kbps) * 1000,
					},
					context,
				);
				return {
					files: [
						{ name: outputName(file!.name, "audio", target), blob },
					],
				};
			},
	};
}

export const videoToMp3 = audioTool(
	"video-to-mp3",
	"Video to MP3",
	"Extract a video soundtrack as MP3",
	videoFiles,
	[bitrate],
);
export const audioToMp3 = audioTool(
	"audio-to-mp3",
	"Audio to MP3",
	"Convert audio files to MP3",
	audioFiles,
	[bitrate],
);
export const audioConverter = audioTool(
	"audio-convert",
	"Audio converter",
	"MP3, WAV, M4A, OGG or FLAC (bitrate applies to lossy formats)",
	[...audioFiles, ...videoFiles],
	[format, bitrate],
);
