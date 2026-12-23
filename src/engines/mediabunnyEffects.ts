import {
	ALL_FORMATS,
	AudioSample,
	AudioSampleSink,
	AudioSampleSource,
	BlobSource,
	BufferTarget,
	CanvasSink,
	Conversion,
	Input,
	Mp4OutputFormat,
	Output,
	QUALITY_HIGH,
	VideoSampleSink,
	VideoSampleSource,
	WebMOutputFormat,
	canEncodeAudio,
	canEncodeVideo,
} from "mediabunny";
import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { ToolError } from "../core/errors";
import type { EditRequest, MediaEngine, TaskControls } from "./types";

async function openVideo(source: Blob) {
	const input = new Input({
		source: new BlobSource(source),
		formats: ALL_FORMATS,
	});
	const video = await input.getPrimaryVideoTrack();
	if (!video || !(await video.canDecode())) {
		input.dispose();
		throw new ToolError(
			"unsupported",
			video
				? "This browser cannot decode this video codec"
				: "This file has no video track",
		);
	}
	return { input, video };
}

async function edit(
	{ source, container, crop, speed = 1 }: EditRequest,
	controls: TaskControls = {},
) {
	const { input, video } = await openVideo(source);
	const mp4 = container === "mp4";
	const videoCodec = mp4 ? "avc" : "vp9";
	const audioCodec = mp4 ? "aac" : "opus";
	const target = new BufferTarget();
	const output = new Output({
		format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
		target,
	});
	try {
		const audio = await input.getPrimaryAudioTrack();
		const width = crop?.width ?? (await video.getDisplayWidth());
		const height = crop?.height ?? (await video.getDisplayHeight());
		if (!(await canEncodeVideo(videoCodec, { width, height })))
			throw new ToolError(
				"unsupported",
				`This browser cannot encode ${width}x${height} ${container.toUpperCase()} video`,
			);
		const copyAudio =
			speed === 1 && (await audio?.getCodec()) === audioCodec;
		if (audio && !copyAudio) {
			const settings = {
				numberOfChannels: await audio.getNumberOfChannels(),
				sampleRate: await audio.getSampleRate(),
			};
			if (
				!(await audio.canDecode()) ||
				!(await canEncodeAudio(audioCodec, settings))
			)
				throw new ToolError(
					"unsupported",
					`This browser cannot convert the audio to ${audioCodec.toUpperCase()}.${mp4 ? " Choose WebM instead." : ""}`,
				);
		}

		if (crop) {
			const conversion = await Conversion.init({
				input,
				output,
				video: { codec: videoCodec, crop },
				audio: { codec: audioCodec },
				showWarnings: false,
			});
			if (!conversion.isValid || conversion.discardedTracks.length)
				throw new ToolError(
					"unsupported",
					"This file cannot be cropped in this browser",
				);
			const cancel = () => void conversion.cancel();
			controls.signal?.addEventListener("abort", cancel, { once: true });
			conversion.onProgress = (fraction) => controls.progress?.(fraction);
			await conversion.execute();
		} else {
			const duration = await input.computeDuration();
			const videoSource = new VideoSampleSource({
				codec: videoCodec,
				bitrate: QUALITY_HIGH,
			});
			output.addVideoTrack(videoSource, {
				rotation: await video.getRotation(),
			});
			const audioSource = audio
				? new AudioSampleSource({ codec: audioCodec, bitrate: 128_000 })
				: undefined;
			if (audioSource) output.addAudioTrack(audioSource);
			await output.start();

			const writeVideo = async () => {
				let next = 0;
				for await (const sample of new VideoSampleSink(
					video,
				).samples()) {
					try {
						controls.signal?.throwIfAborted();
						const time = Math.max(0, sample.timestamp / speed);
						if (time + 0.001 < next) continue;
						next = time + 1 / 60;
						controls.progress?.(sample.timestamp / duration);
						sample.setTimestamp(time);
						sample.setDuration(
							Math.max(
								sample.duration / speed,
								speed > 1 ? 1 / 60 : 0,
							),
						);
						await videoSource.add(sample);
					} finally {
						sample.close();
					}
				}
				videoSource.close();
			};

			const writeAudio = async () => {
				if (!audio || !audioSource) return;
				let position = 0;
				let written: number | undefined;
				for await (const sample of new AudioSampleSink(
					audio,
				).samples()) {
					const {
						numberOfFrames,
						numberOfChannels,
						sampleRate,
						timestamp,
					} = sample;
					controls.signal?.throwIfAborted();
					written ??= Math.max(
						0,
						Math.round((timestamp / speed) * sampleRate),
					);
					const count = Math.max(
						0,
						Math.ceil((numberOfFrames - position) / speed),
					);
					const data = new Float32Array(count * numberOfChannels);
					const plane = new Float32Array(numberOfFrames);
					for (
						let channel = 0;
						channel < numberOfChannels;
						channel++
					) {
						sample.copyTo(plane, {
							planeIndex: channel,
							format: "f32-planar",
						});
						for (let i = 0; i < count; i++) {
							const at = position + i * speed;
							const low = Math.floor(at);
							const a = plane[low]!;
							data[channel * count + i] =
								a +
								(plane[Math.min(low + 1, numberOfFrames - 1)]! -
									a) *
									(at - low);
						}
					}
					position += count * speed - numberOfFrames;
					sample.close();
					if (!count) continue;
					const resampled = new AudioSample({
						data,
						format: "f32-planar",
						numberOfChannels,
						sampleRate,
						timestamp: written / sampleRate,
					});
					written += count;
					await audioSource.add(resampled);
					resampled.close();
				}
				audioSource.close();
			};

			await Promise.all([writeVideo(), writeAudio()]);
			await output.finalize();
		}
		return new Blob([target.buffer!], { type: `video/${container}` });
	} catch (error) {
		if (output.state === "started") await output.cancel();
		throw error;
	} finally {
		input.dispose();
	}
}

export const effectOperations: Pick<MediaEngine, "edit" | "renderGif"> = {
	edit,
	async renderGif({ source, timestamps, fps, width, height }, controls = {}) {
		const { input, video } = await openVideo(source);
		try {
			const sink = new CanvasSink(video, {
				width,
				height,
				fit: "contain",
				poolSize: 1,
			});
			const gif = GIFEncoder();
			let index = 0;
			for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
				controls.signal?.throwIfAborted();
				if (wrapped) {
					const canvas = wrapped.canvas as OffscreenCanvas;
					const { data } = canvas
						.getContext("2d")!
						.getImageData(0, 0, canvas.width, canvas.height);
					const palette = quantize(data, 256);
					const delay =
						(Math.round(((index + 1) * 100) / fps) -
							Math.round((index * 100) / fps)) *
						10;
					gif.writeFrame(
						applyPalette(data, palette),
						canvas.width,
						canvas.height,
						{ palette, delay },
					);
				}
				controls.progress?.(++index / timestamps.length);
			}
			gif.finish();
			return new Blob([gif.bytes()], { type: "image/gif" });
		} finally {
			input.dispose();
		}
	},
};
