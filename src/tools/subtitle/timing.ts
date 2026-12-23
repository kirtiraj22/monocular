import { ToolError } from "../../core/errors";
import { setCueTiming, shiftCues, synchronize } from "../../shared/retime";
import { parseTimestamp } from "../../shared/subtitles";
import { createSubtitleTool } from "./createSubtitleTool";

function time(value: unknown): number {
	const parsed = parseTimestamp(String(value));
	if (parsed === undefined)
		throw new ToolError(
			"invalid-options",
			"Use the time format 00:00:00.000",
		);
	return parsed;
}

const isCueNumber = (value: unknown) => Number.isInteger(value);

export const timingEditor = createSubtitleTool({
	id: "subtitle-timing",
	name: "Subtitle timing editor",
	description: "Shift a range of cues or retime one cue",
	fields: [
		{
			key: "action",
			label: "Action",
			type: "select",
			default: "shift",
			choices: ["shift", "set"],
		},
		{
			key: "firstCue",
			label: "First cue",
			type: "number",
			default: 1,
			min: 1,
		},
		{
			key: "lastCue",
			label: "Last cue (0 = end)",
			type: "number",
			default: 0,
			min: 0,
		},
		{ key: "offsetMs", label: "Shift (ms)", type: "number", default: 0 },
		{
			key: "start",
			label: "New start",
			type: "text",
			default: "00:00:00.000",
		},
		{ key: "end", label: "New end", type: "text", default: "00:00:01.000" },
	],
	validate: ({ firstCue, lastCue }) =>
		isCueNumber(firstCue) && isCueNumber(lastCue)
			? undefined
			: "Cue numbers must be whole numbers",
	transform: ({ format, cues }, options) => ({
		format,
		cues:
			options.action === "set"
				? setCueTiming(
						cues,
						Number(options.firstCue),
						time(options.start),
						time(options.end),
					)
				: shiftCues(
						cues,
						Math.round(Number(options.offsetMs)),
						Number(options.firstCue),
						Number(options.lastCue) || cues.length,
					),
	}),
});

export const synchronizer = createSubtitleTool({
	id: "subtitle-sync",
	name: "Subtitle synchronizer",
	description: "Fix offset and drift using one or two reference cues",
	fields: [
		{
			key: "firstCue",
			label: "First reference cue",
			type: "number",
			default: 1,
			min: 1,
		},
		{
			key: "firstTime",
			label: "It should start at",
			type: "text",
			default: "00:00:00.000",
		},
		{
			key: "secondCue",
			label: "Second reference cue (0 = none)",
			type: "number",
			default: 0,
			min: 0,
		},
		{
			key: "secondTime",
			label: "It should start at",
			type: "text",
			default: "00:00:00.000",
		},
	],
	validate: ({ firstCue, secondCue }) =>
		isCueNumber(firstCue) && isCueNumber(secondCue)
			? undefined
			: "Cue numbers must be whole numbers",
	transform: ({ format, cues }, options) => ({
		format,
		cues: synchronize(
			cues,
			{ cue: Number(options.firstCue), time: time(options.firstTime) },
			options.secondCue
				? {
						cue: Number(options.secondCue),
						time: time(options.secondTime),
					}
				: undefined,
		),
	}),
});
