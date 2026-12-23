import { ToolError } from "../core/errors";
import type { ToolDefinition } from "../core/types";
import { outputName } from "../files/validate";

const even = (value: number) => Math.max(2, Math.floor(value / 2) * 2);

export const vertical: ToolDefinition = {
	id: "vertical",
	name: "Vertical (9:16) converter",
	category: "video",
	description: "Reformat landscape video for Shorts, Reels and TikTok",
	input: { mode: "each", extensions: ["mp4", "m4v", "mov", "webm", "mkv"] },
	outputTypes: ["video/mp4", "video/webm"],
	fields: [
		{
			key: "mode",
			label: "Mode",
			type: "select",
			default: "fill",
			choices: ["fill", "fit"],
		},
		{
			key: "size",
			label: "Size",
			type: "select",
			default: "1080x1920",
			choices: ["1080x1920", "720x1280"],
		},
		{
			key: "format",
			label: "Output format",
			type: "select",
			default: "mp4",
			choices: ["mp4", "webm"],
		},
	],
	requires: ["video-decode", "video-encode"],
	execution: "worker",
	load:
		async () =>
		async ([file], options, { media, signal, progress }) => {
			const info = await media.probe(file!);
			if (!info.video)
				throw new ToolError(
					"invalid-input",
					"This file has no video track",
				);
			const container = options.format as "mp4" | "webm";
			const [width, height] = String(options.size)
				.split("x")
				.map(Number) as [number, number];
			let source: Blob = file!;
			if (options.mode === "fill") {
				const wide = info.video.width / info.video.height > 9 / 16;
				const cropWidth = wide
					? even((info.video.height * 9) / 16)
					: even(info.video.width);
				const cropHeight = wide
					? even(info.video.height)
					: even((info.video.width * 16) / 9);
				const crop = {
					left: even((info.video.width - cropWidth) / 2),
					top: even((info.video.height - cropHeight) / 2),
					width: cropWidth,
					height: cropHeight,
				};
				source = await media.edit(
					{ source: file!, container, crop },
					{ signal, progress: (fraction) => progress(fraction / 2) },
				);
			}
			const blob = await media.convert(
				{ source, container, video: { width, height } },
				{
					signal,
					progress: (fraction) =>
						progress(
							options.mode === "fill"
								? 0.5 + fraction / 2
								: fraction,
						),
				},
			);
			return {
				files: [
					{
						name: outputName(file!.name, "vertical", container),
						blob,
					},
				],
			};
		},
};
