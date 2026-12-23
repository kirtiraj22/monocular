import type { ToolRunner } from "../../../core/types";

const vertical = {
	width: 1080,
	height: 1920,
	frameRate: 30,
	container: "mp4",
	videoCodec: "h264",
	audioCodec: "aac",
	audioKbps: 128,
};

const presets: Record<string, typeof vertical & { videoKbps: number }> = {
	reels: { ...vertical, videoKbps: 8000 },
	shorts: { ...vertical, videoKbps: 10000 },
	tiktok: { ...vertical, videoKbps: 8000 },
};

export const run: ToolRunner = async (_, options) => ({
	files: [],
	data: presets[String(options.platform)],
});
