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
import {
	drawScene,
	outputSize,
	type Aspect,
	type Look,
	type Zoom,
} from "./scene";

interface Message {
	file: File;
	aspect: Aspect;
	height: 1080 | 720;
	look: Look;
	zooms: Zoom[];
	trim: { start: number; end: number };
}

onmessage = async ({ data }: MessageEvent<Message>) => {
	const input = new Input({
		source: new BlobSource(data.file),
		formats: ALL_FORMATS,
	});
	try {
		if (data.file.size > 1_500_000_000)
			throw new Error(
				"Recordings over about 1.5 GB are not supported yet because the result is built in memory.",
			);
		const video = await input.getPrimaryVideoTrack();
		if (!video) throw new Error("This file has no video track.");
		const [width, height] = outputSize(data.aspect, data.height);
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
				"This browser cannot encode video here. Try Chrome or Edge on a desktop.",
			);
		const container = mp4 ? "mp4" : "webm";
		const target = new BufferTarget();
		const output = new Output({
			format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
			target,
		});
		const canvas = new OffscreenCanvas(width, height);
		const paint = canvas.getContext("2d")!;
		const sourceSize = {
			width: await video.getDisplayWidth(),
			height: await video.getDisplayHeight(),
		};
		const conversion = await Conversion.init({
			input,
			output,
			trim: data.trim,
			video: {
				codec: mp4 ? "avc" : "vp9",
				frameRate: 30,
				processedWidth: width,
				processedHeight: height,
				process: (sample) => {
					drawScene(
						paint,
						width,
						height,
						{
							...sourceSize,
							draw: (ctx, x, y, w, h) =>
								sample.draw(ctx, x, y, w, h),
						},
						sample.timestamp,
						data.look,
						data.zooms,
					);
					return canvas;
				},
			},
			audio: { codec: mp4 ? "aac" : "opus" },
			showWarnings: false,
		});
		if (!conversion.isValid)
			throw new Error(
				"This recording cannot be processed in this browser.",
			);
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
