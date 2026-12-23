import { ToolError } from "../../core/errors";
import type { Options, ToolDefinition } from "../../core/types";
import { outputName } from "../../files/validate";
import {
	parseSubtitles,
	serialize,
	type SubtitleFormat,
	type Subtitles,
} from "../../shared/subtitles";

interface SubtitleToolConfig extends Pick<
	ToolDefinition,
	"id" | "name" | "description"
> {
	accepts?: readonly SubtitleFormat[];
	target?: SubtitleFormat;
	fields?: ToolDefinition["fields"];
	validate?: ToolDefinition["validate"];
	transform?: (subtitles: Subtitles, options: Options) => Subtitles;
}

async function read(file: File) {
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(
			await file.arrayBuffer(),
		);
	} catch {
		throw new ToolError(
			"invalid-input",
			`${file.name} is not valid UTF-8 text`,
		);
	}
}

export function createSubtitleTool({
	accepts = ["srt", "vtt"],
	target,
	fields = [],
	transform,
	...config
}: SubtitleToolConfig): ToolDefinition {
	return {
		...config,
		category: "subtitle",
		input: { mode: "each", extensions: accepts, maxBytes: 5_000_000 },
		outputTypes: ["application/x-subrip", "text/vtt"],
		fields,
		requires: [],
		execution: "main",
		load:
			async () =>
			async (files, options, { signal }) => {
				const outputs = [];
				const data = [];
				for (const file of files) {
					signal.throwIfAborted();
					const parsed = parseSubtitles(await read(file));
					if (!accepts.includes(parsed.format))
						throw new ToolError(
							"invalid-input",
							`${file.name} is not ${accepts.join(" or ").toUpperCase()}`,
						);
					const result = transform?.(parsed, options) ?? parsed;
					const format = target ?? parsed.format;
					const type =
						format === "vtt" ? "text/vtt" : "application/x-subrip";
					outputs.push({
						name: outputName(file.name, config.id, format),
						blob: new Blob([serialize(result, format)], { type }),
					});
					data.push(result);
				}
				return { files: outputs, data };
			},
	};
}
