import type { ToolRunner } from "../../../core/types";
import { round, sizeInMegabytes } from "../../../shared/math";

export const run: ToolRunner = async (_, options) => ({
	files: [],
	data: {
		sizeMb: round(
			sizeInMegabytes(
				Number(options.videoKbps) + Number(options.audioKbps),
				Number(options.seconds),
			),
		),
	},
});
