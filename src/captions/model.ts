import type { Cue } from "../shared/subtitles";

export const activeCue = (cues: Cue[], ms: number) =>
	cues.findIndex((cue) => ms >= cue.start && ms < cue.end);

export function splitCue(cues: Cue[], index: number, time: number): Cue[] {
	const cue = cues[index];
	if (!cue) throw new Error("Select a caption first");
	if (time <= cue.start + 100 || time >= cue.end - 100)
		throw new Error("Move the playhead inside this caption first");
	const words = cue.text.replace(/\n/g, " ").split(/\s+/).filter(Boolean);
	if (words.length < 2) throw new Error("This caption has only one word");
	const cut = Math.min(
		words.length - 1,
		Math.max(
			1,
			Math.round(
				(words.length * (time - cue.start)) / (cue.end - cue.start),
			),
		),
	);
	return [
		...cues.slice(0, index),
		{ ...cue, end: time, text: words.slice(0, cut).join(" ") },
		{ ...cue, start: time, text: words.slice(cut).join(" ") },
		...cues.slice(index + 1),
	];
}

export function mergeCue(cues: Cue[], index: number): Cue[] {
	const cue = cues[index];
	const next = cues[index + 1];
	if (!cue || !next) throw new Error("There is no next caption to merge");
	return [
		...cues.slice(0, index),
		{
			...cue,
			end: next.end,
			text: `${cue.text} ${next.text}`.replace(/\s+/g, " "),
		},
		...cues.slice(index + 2),
	];
}
