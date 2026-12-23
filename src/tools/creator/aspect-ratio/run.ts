import type { ToolRunner } from "../../../core/types";
import { greatestCommonDivisor, round, toEven } from "../../../shared/math";

export const run: ToolRunner = async (_, options) => {
	const width = Number(options.width);
	const height = Number(options.height);
	const targetWidth = Number(options.targetWidth);
	const divisor = greatestCommonDivisor(width, height);
	return {
		files: [],
		data: {
			ratio: `${width / divisor}:${height / divisor}`,
			decimal: round(width / height, 4),
			scaled: {
				width: toEven(targetWidth),
				height: toEven((targetWidth * height) / width),
			},
		},
	};
};
