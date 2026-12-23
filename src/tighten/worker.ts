import {
	ALL_FORMATS,
	AudioSample,
	AudioSampleSink,
	AudioSampleSource,
	BlobSource,
	BufferTarget,
	Input,
	Mp4OutputFormat,
	Output,
	QUALITY_HIGH,
	VideoSampleSink,
	VideoSampleSource,
	WavOutputFormat,
	WebMOutputFormat,
	canEncodeAudio,
	canEncodeVideo,
} from "mediabunny";
import { WINDOW } from "./detect";

type Message =
	| { type: "analyze"; file: File }
	| { type: "export"; file: File; ranges: [number, number][] };
type AudioTrack = NonNullable<
	Awaited<ReturnType<Input["getPrimaryAudioTrack"]>>
>;
type VideoTrack = NonNullable<
	Awaited<ReturnType<Input["getPrimaryVideoTrack"]>>
>;

const post = (message: object, transfer: Transferable[] = []) =>
	postMessage(message, { transfer });
const open = (file: File) =>
	new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

async function analyze(file: File) {
	const input = open(file);
	try {
		const audio = await input.getPrimaryAudioTrack();
		if (!audio)
			throw new Error(
				"This file has no audio track, so there is no silence to detect.",
			);
		if (!(await audio.canDecode()))
			throw new Error(
				`This browser cannot decode ${(await audio.getCodec()) ?? "this"} audio.`,
			);
		const duration = await input.computeDuration();
		const hasVideo = Boolean(await input.getPrimaryVideoTrack());
		const rate = await audio.getSampleRate();
		const size = Math.ceil(duration / WINDOW) + 2;
		const sums = new Float64Array(size);
		const counts = new Float64Array(size);
		for await (const sample of new AudioSampleSink(audio).samples()) {
			const {
				numberOfFrames: frames,
				numberOfChannels: channels,
				timestamp,
			} = sample;
			const plane = new Float32Array(frames);
			const energy = new Float32Array(frames);
			for (let channel = 0; channel < channels; channel++) {
				sample.copyTo(plane, {
					planeIndex: channel,
					format: "f32-planar",
				});
				for (let i = 0; i < frames; i++)
					energy[i] = energy[i]! + (plane[i]! * plane[i]!) / channels;
			}
			const base = Math.round(timestamp * rate);
			for (let i = 0; i < frames; i++) {
				const window = Math.floor((base + i) / (rate * WINDOW));
				if (window >= 0 && window < size) {
					sums[window] = sums[window]! + energy[i]!;
					counts[window] = counts[window]! + 1;
				}
			}
			sample.close();
			post({ type: "progress", value: timestamp / duration });
		}
		const levels = new Float32Array(Math.ceil(duration / WINDOW));
		levels.forEach(
			(_, i) =>
				(levels[i] = counts[i]
					? 10 * Math.log10(sums[i]! / counts[i]! + 1e-12)
					: -120),
		);
		post({ type: "analyzed", duration, levels, hasVideo }, [levels.buffer]);
	} finally {
		input.dispose();
	}
}

async function writeVideo(
	track: VideoTrack,
	source: VideoSampleSource,
	ranges: [number, number][],
	advance: (seconds: number) => void,
) {
	let offset = 0;
	for (const [start, end] of ranges) {
		for await (const sample of new VideoSampleSink(track).samples(
			start,
			end,
		)) {
			try {
				sample.setTimestamp(
					offset + Math.max(sample.timestamp, start) - start,
				);
				await source.add(sample);
			} finally {
				sample.close();
			}
		}
		offset += end - start;
		advance(end - start);
	}
	source.close();
}

async function writeAudio(
	track: AudioTrack,
	source: AudioSampleSource,
	ranges: [number, number][],
	advance?: (seconds: number) => void,
) {
	let offset = 0;
	for (const [start, end] of ranges) {
		for await (const sample of new AudioSampleSink(track).samples(
			start,
			end,
		)) {
			const {
				numberOfFrames: frames,
				numberOfChannels: channels,
				sampleRate,
				timestamp,
			} = sample;
			const from = Math.max(
				0,
				Math.round((start - timestamp) * sampleRate),
			);
			const count =
				Math.min(frames, Math.round((end - timestamp) * sampleRate)) -
				from;
			if (count > 0) {
				const data = new Float32Array(count * channels);
				const plane = new Float32Array(frames);
				for (let channel = 0; channel < channels; channel++) {
					sample.copyTo(plane, {
						planeIndex: channel,
						format: "f32-planar",
					});
					data.set(
						plane.subarray(from, from + count),
						channel * count,
					);
				}
				const piece = new AudioSample({
					data,
					format: "f32-planar",
					numberOfChannels: channels,
					sampleRate,
					timestamp: offset + timestamp + from / sampleRate - start,
				});
				await source.add(piece);
				piece.close();
			}
			sample.close();
		}
		offset += end - start;
		advance?.(end - start);
	}
	source.close();
}

async function exportRanges(file: File, ranges: [number, number][]) {
	if (file.size > 1_500_000_000)
		throw new Error(
			"Files over about 1.5 GB are not supported yet because the result is built in memory.",
		);
	const input = open(file);
	try {
		const video = await input.getPrimaryVideoTrack();
		const audio = await input.getPrimaryAudioTrack();
		if (!audio) throw new Error("This file has no audio track.");
		const settings = {
			numberOfChannels: await audio.getNumberOfChannels(),
			sampleRate: await audio.getSampleRate(),
		};
		let container: "mp4" | "webm" | "wav" = "wav";
		let note: string | undefined;
		if (video) {
			const size = {
				width: await video.getDisplayWidth(),
				height: await video.getDisplayHeight(),
			};
			const mp4 =
				(await canEncodeVideo("avc", size)) &&
				(await canEncodeAudio("aac", settings));
			const webm =
				(await canEncodeVideo("vp9", size)) &&
				(await canEncodeAudio("opus", settings));
			if (!mp4 && !webm)
				throw new Error(
					"This browser cannot encode video here. Try Chrome or Edge on a desktop.",
				);
			container = mp4 ? "mp4" : "webm";
			if (!mp4)
				note =
					"Saved as WebM because this browser cannot encode H.264/AAC.";
		} else if (!(await canEncodeAudio("pcm-s16", settings)))
			throw new Error("This browser cannot write audio output.");
		const target = new BufferTarget();
		const output = new Output({
			format:
				container === "mp4"
					? new Mp4OutputFormat()
					: container === "webm"
						? new WebMOutputFormat()
						: new WavOutputFormat(),
			target,
		});
		const total = ranges.reduce(
			(sum, [start, end]) => sum + end - start,
			0,
		);
		let done = 0;
		const advance = (seconds: number) =>
			post({
				type: "progress",
				value: Math.min(1, (done += seconds) / total),
			});
		const audioSource = new AudioSampleSource({
			codec:
				container === "mp4"
					? "aac"
					: container === "webm"
						? "opus"
						: "pcm-s16",
			bitrate: 160_000,
		});
		const jobs: Promise<void>[] = [];
		if (video) {
			const videoSource = new VideoSampleSource({
				codec: container === "mp4" ? "avc" : "vp9",
				bitrate: QUALITY_HIGH,
			});
			output.addVideoTrack(videoSource, {
				rotation: await video.getRotation(),
			});
			output.addAudioTrack(audioSource);
			await output.start();
			jobs.push(
				writeVideo(video, videoSource, ranges, advance),
				writeAudio(audio, audioSource, ranges),
			);
		} else {
			output.addAudioTrack(audioSource);
			await output.start();
			jobs.push(writeAudio(audio, audioSource, ranges, advance));
		}
		await Promise.all(jobs);
		await output.finalize();
		post({
			type: "exported",
			blob: new Blob([target.buffer!], {
				type: container === "wav" ? "audio/wav" : `video/${container}`,
			}),
			container,
			note,
		});
	} finally {
		input.dispose();
	}
}

onmessage = async ({ data }: MessageEvent<Message>) => {
	try {
		if (data.type === "analyze") await analyze(data.file);
		else await exportRanges(data.file, data.ranges);
	} catch (error) {
		post({
			type: "error",
			message: error instanceof Error ? error.message : String(error),
		});
	}
};
