import { createSubtitleTool } from "./createSubtitleTool";

export const subtitleParser = createSubtitleTool({
	id: "subtitle-parser",
	name: "Subtitle parser",
	description: "Validate, read and regenerate SRT or VTT",
});

export const srtToVtt = createSubtitleTool({
	id: "srt-to-vtt",
	name: "SRT to VTT",
	description: "Convert SRT to WebVTT",
	accepts: ["srt"],
	target: "vtt",
});

export const vttToSrt = createSubtitleTool({
	id: "vtt-to-srt",
	name: "VTT to SRT",
	description: "Convert WebVTT to SRT",
	accepts: ["vtt"],
	target: "srt",
});
