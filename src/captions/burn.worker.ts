import {
	ALL_FORMATS,
	BlobSource,
	BufferTarget,
	Conversion,
	Input,
	Mp4OutputFormat,
	Output,
	WebMOutputFormat,
	canEncodeAudio,
	canEncodeVideo,
} from "mediabunny";
import { drawCaption, type CaptionStyle } from "./style";

interface Message {
	file: File;
	cues: { start: number; end: number; text: string }[];
	style: CaptionStyle;
}

onmessage = async ({ data }: MessageEvent<Message>) => {
	const input = new Input({
		source: new BlobSource(data.file),
		formats: ALL_FORMATS,
	});
	try {
		if (data.file.size > 1_500_000_000)
			throw new Error(
				"Videos over about 1.5 GB are not supported yet because the result is built in memory.",
			);
		const video = await input.getPrimaryVideoTrack();
		if (!video) throw new Error("This file has no video track.");
		const width = await video.getDisplayWidth();
		const height = await video.getDisplayHeight();
		const audio = await input.getPrimaryAudioTrack();
		const settings = audio
			? {
					numberOfChannels: await audio.getNumberOfChannels(),
					sampleRate: await audio.getSampleRate(),
				}
			: undefined;
		const sourceAudio = audio ? await audio.getCodec() : null;
		const supports = async (
			videoCodec: "avc" | "vp9",
			audioCodec: "aac" | "opus",
		) =>
			(await canEncodeVideo(videoCodec, { width, height })) &&
			(!settings ||
				sourceAudio === audioCodec ||
				(await canEncodeAudio(audioCodec, settings)));
		const mp4 = await supports("avc", "aac");
		const webm = !mp4 && (await supports("vp9", "opus"));
		if (!mp4 && !webm)
			throw new Error(
				"This browser cannot encode video for burned-in captions. Try Chrome or Edge on a desktop.",
			);
		const container = mp4 ? "mp4" : "webm";
		const target = new BufferTarget();
		const output = new Output({
			format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
			target,
		});
		const canvas = new OffscreenCanvas(width, height);
		const paint = canvas.getContext("2d")!;
		const conversion = await Conversion.init({
			input,
			output,
			video: {
				codec: mp4 ? "avc" : "vp9",
				processedWidth: width,
				processedHeight: height,
				process: (sample) => {
					sample.draw(paint, 0, 0, width, height);
					const ms = sample.timestamp * 1000;
					const cue = data.cues.find(
						(item) => ms >= item.start && ms < item.end,
					);
					if (cue)
						drawCaption(paint, cue.text, width, height, data.style);
					return canvas;
				},
			},
			audio: { codec: mp4 ? "aac" : "opus" },
			showWarnings: false,
		});
		if (!conversion.isValid)
			throw new Error("This video cannot be processed in this browser.");
		conversion.onProgress = (value) =>
			postMessage({ type: "progress", value });
		await conversion.execute();
		postMessage({
			type: "done",
			blob: new Blob([target.buffer!], { type: `video/${container}` }),
			container,
			note: mp4
				? undefined
				: "Saved as WebM because this browser cannot encode H.264/AAC.",
		});
	} catch (error) {
		postMessage({
			type: "error",
			message: error instanceof Error ? error.message : String(error),
		});
	} finally {
		input.dispose();
	}
};
