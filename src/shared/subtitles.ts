import { ToolError } from "../core/errors";

export type SubtitleFormat = "srt" | "vtt";

export interface Cue {
	start: number;
	end: number;
	text: string;
	settings?: string;
}

export interface Subtitles {
	format: SubtitleFormat;
	cues: Cue[];
}

const invalid = (message: string) => new ToolError("invalid-input", message);

export function parseTimestamp(value: string): number | undefined {
	const match = /^(?:(\d+):)?([0-5]?\d):([0-5]\d)[,.](\d{3})$/.exec(
		value.trim(),
	);
	if (!match) return undefined;
	const [, hours = "0", minutes, seconds, millis] = match;
	return (
		((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000 +
		Number(millis)
	);
}

export function formatTimestamp(total: number, format: SubtitleFormat): string {
	const ms = Math.max(0, Math.round(total));
	const pad = (value: number, size = 2) => String(value).padStart(size, "0");
	const clock = [ms / 3_600_000, (ms / 60_000) % 60, (ms / 1000) % 60]
		.map((v) => pad(Math.floor(v)))
		.join(":");
	return `${clock}${format === "srt" ? "," : "."}${pad(ms % 1000, 3)}`;
}

export function parseSubtitles(source: string): Subtitles {
	const blocks = source
		.replace(/^\uFEFF/, "")
		.replace(/\r\n?/g, "\n")
		.trim()
		.split(/\n[ \t]*\n\s*/);
	const format: SubtitleFormat = /^WEBVTT(\s|$)/.test(blocks[0] ?? "")
		? "vtt"
		: "srt";
	const cues: Cue[] = [];
	for (const block of format === "vtt" ? blocks.slice(1) : blocks) {
		if (
			!block ||
			(format === "vtt" && /^(NOTE|STYLE|REGION)(\s|$)/.test(block))
		)
			continue;
		const lines = block.split("\n");
		const at = lines.findIndex((line) => line.includes("-->"));
		const label = `Cue ${cues.length + 1}`;
		if (at < 0 || at > 1) throw invalid(`${label}: missing timing line`);
		const [from = "", rest = ""] = lines[at]!.split("-->");
		const [to = "", ...settings] = rest.trim().split(/\s+/);
		const start = parseTimestamp(from);
		const end = parseTimestamp(to);
		if (start === undefined || end === undefined)
			throw invalid(`${label}: invalid timestamp`);
		if (end <= start) throw invalid(`${label}: end must be after start`);
		cues.push({
			start,
			end,
			text: lines.slice(at + 1).join("\n"),
			settings: settings.join(" ") || undefined,
		});
	}
	if (!cues.length) throw invalid("No subtitle cues found");
	return { format, cues };
}

const toPlain = (text: string) =>
	text
		.replace(/<\/?(?:c|v|lang|ruby|rt)(?:[.\s][^>]*)?>|<\d[\d:.]*>/g, "")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&nbsp;/g, " ")
		.replace(/&amp;/g, "&");

const toVttText = (text: string) =>
	text
		.replace(/&(?!(?:amp|lt|gt|nbsp|lrm|rlm);)/g, "&amp;")
		.replace(/-->/g, "--&gt;");

export function serialize(
	{ format, cues }: Subtitles,
	target: SubtitleFormat,
): string {
	const blocks = cues.map((cue, index) => {
		const text =
			format === target
				? cue.text
				: target === "vtt"
					? toVttText(cue.text)
					: toPlain(cue.text);
		const settings =
			target === "vtt" && cue.settings ? ` ${cue.settings}` : "";
		const timing = `${formatTimestamp(cue.start, target)} --> ${formatTimestamp(cue.end, target)}${settings}`;
		return `${target === "srt" ? `${index + 1}\n` : ""}${timing}\n${text}`;
	});
	return `${target === "vtt" ? "WEBVTT\n\n" : ""}${blocks.join("\n\n")}\n`;
}
