import { describe, expect, it } from "vitest";
import { createToolkit } from "../src";
import type { Options } from "../src/core/types";

const { registry, execute } = createToolkit();
const srt =
	"\uFEFF1\r\n00:00:01,000 --> 00:00:02,000\r\nTom & Jerry\r\n\r\n2\r\n00:00:11,000 --> 00:00:12,000\r\n<i>Bye</i>\r\n";
const vtt =
	"WEBVTT\n\nNOTE skip\n\nintro\n00:01.000 --> 00:02.000 align:start\n<v Ann>A &amp; B</v>\n";

async function run(
	id: string,
	text: string,
	name: string,
	options: Options = {},
) {
	const result = await execute(
		registry.get(id),
		[new File([text], name)],
		options,
	);
	return result.files[0]!.blob.text();
}

describe("subtitle tools", () => {
	it("parses and regenerates SRT", async () => {
		expect(await run("subtitle-parser", srt, "a.srt")).toBe(
			srt.slice(1).replace(/\r/g, ""),
		);
	});

	it("rejects malformed input", async () => {
		for (const bad of [
			"",
			"hello",
			"1\n00:00:02,000 --> 00:00:01,000\nx",
			"1\n00:99:00,000 --> 01:00:00,000\nx",
		])
			await expect(
				run("subtitle-parser", bad || " ", "a.srt"),
			).rejects.toMatchObject({ code: "invalid-input" });
	});

	it("converts SRT to VTT", async () => {
		const out = await run("srt-to-vtt", srt, "a.srt");
		expect(out).toContain(
			"WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nTom &amp; Jerry",
		);
		await expect(run("srt-to-vtt", vtt, "a.srt")).rejects.toMatchObject({
			code: "invalid-input",
		});
	});

	it("converts VTT to SRT", async () => {
		expect(await run("vtt-to-srt", vtt, "a.vtt")).toBe(
			"1\n00:00:01,000 --> 00:00:02,000\nA & B\n",
		);
	});

	it("shifts a range and retimes one cue", async () => {
		const shifted = await run("subtitle-timing", srt, "a.srt", {
			firstCue: 2,
			offsetMs: 500,
		});
		expect(shifted).toContain("00:00:01,000 -->");
		expect(shifted).toContain("00:00:11,500 --> 00:00:12,500");
		const set = await run("subtitle-timing", srt, "a.srt", {
			action: "set",
			start: "00:00:03.000",
			end: "00:00:04.000",
		});
		expect(set).toContain("00:00:03,000 --> 00:00:04,000");
		await expect(
			run("subtitle-timing", srt, "a.srt", { offsetMs: -5000 }),
		).rejects.toMatchObject({ code: "invalid-options" });
		await expect(
			run("subtitle-timing", srt, "a.srt", { firstCue: 9 }),
		).rejects.toMatchObject({ code: "invalid-options" });
	});

	it("synchronizes offset and drift", async () => {
		expect(
			await run("subtitle-sync", srt, "a.srt", {
				firstTime: "00:00:02.000",
			}),
		).toContain("00:00:12,000 --> 00:00:13,000");
		const drift = await run("subtitle-sync", srt, "a.srt", {
			firstTime: "00:00:02.000",
			secondCue: 2,
			secondTime: "00:00:22.000",
		});
		expect(drift).toContain("00:00:22,000 --> 00:00:24,000");
		await expect(
			run("subtitle-sync", srt, "a.srt", { secondCue: 1 }),
		).rejects.toMatchObject({ code: "invalid-options" });
	});
});
