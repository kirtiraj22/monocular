export interface Cut {
	id: number;
	start: number;
	end: number;
}

export interface Settings {
	thresholdDb: number;
	minSilence: number;
	padding: number;
}

export const WINDOW = 0.01;

export function suggestThreshold(levels: Float32Array) {
	const sorted = Float32Array.from(levels).sort();
	const at = (fraction: number) =>
		sorted[Math.floor(fraction * (sorted.length - 1))]!;
	const noise = at(0.1);
	const speech = at(0.9);
	return Math.round(
		Math.min(-25, Math.max(-60, noise + (speech - noise) * 0.25)),
	);
}

export function findCuts(
	levels: Float32Array,
	duration: number,
	{ thresholdDb, minSilence, padding }: Settings,
): Cut[] {
	const cuts: Cut[] = [];
	let from = -1;
	const close = (end: number) => {
		const start = from * WINDOW;
		if (end - start >= minSilence && end - start - 2 * padding > 0.05)
			cuts.push({
				id: cuts.length,
				start: start + padding,
				end: end - padding,
			});
		from = -1;
	};
	levels.forEach((level, index) => {
		if (level < thresholdDb) {
			if (from < 0) from = index;
		} else if (from >= 0) close(index * WINDOW);
	});
	if (from >= 0) close(duration);
	return cuts;
}

export function keepRanges(
	cuts: Cut[],
	restored: ReadonlySet<number>,
	duration: number,
) {
	const ranges: [number, number][] = [];
	let at = 0;
	for (const cut of cuts) {
		if (restored.has(cut.id)) continue;
		if (cut.start > at) ranges.push([at, cut.start]);
		at = cut.end;
	}
	if (at < duration) ranges.push([at, duration]);
	return ranges;
}
