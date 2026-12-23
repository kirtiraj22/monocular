import type { ToolRunner } from "../../../core/types";

export const run: ToolRunner = async (_, options) => {
	const totalKbps = (Number(options.sizeMb) * 8000) / Number(options.seconds);
	return {
		files: [],
		data: {
			totalKbps: Math.floor(totalKbps),
			videoKbps: Math.floor(totalKbps - Number(options.audioKbps)),
		},
	};
};
