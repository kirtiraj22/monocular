import { ToolError } from "../core/errors";
import type { Cue } from "./subtitles";

const invalid = (message: string) => new ToolError("invalid-options", message);

function cueAt(cues: Cue[], number: number): Cue {
	const cue = cues[number - 1];
	if (!cue) throw invalid(`Cue ${number} does not exist`);
	return cue;
}

export function shiftCues(
	cues: Cue[],
	offset: number,
	first = 1,
	last = cues.length,
): Cue[] {
	cueAt(cues, first);
	cueAt(cues, last);
	if (last < first) throw invalid("Last cue must not precede first cue");
	return cues.map((cue, index) => {
		if (index < first - 1 || index > last - 1) return cue;
		if (cue.start + offset < 0)
			throw invalid("Shift would move a cue before zero");
		return { ...cue, start: cue.start + offset, end: cue.end + offset };
	});
}

export function setCueTiming(
	cues: Cue[],
	number: number,
	start: number,
	end: number,
): Cue[] {
	cueAt(cues, number);
	if (end <= start) throw invalid("End must be after start");
	return cues.map((cue, index) =>
		index === number - 1 ? { ...cue, start, end } : cue,
	);
}

export interface SyncPoint {
	cue: number;
	time: number;
}

export function synchronize(
	cues: Cue[],
	first: SyncPoint,
	second?: SyncPoint,
): Cue[] {
	const origin = cueAt(cues, first.cue).start;
	let scale = 1;
	if (second) {
		scale =
			(second.time - first.time) /
			(cueAt(cues, second.cue).start - origin);
		if (!Number.isFinite(scale) || scale <= 0)
			throw invalid("Sync points must be distinct and in the same order");
	}
	const map = (time: number) =>
		Math.round(first.time + (time - origin) * scale);
	return cues.map((cue) => {
		if (map(cue.start) < 0)
			throw invalid("Sync would move a cue before zero");
		return { ...cue, start: map(cue.start), end: map(cue.end) };
	});
}
