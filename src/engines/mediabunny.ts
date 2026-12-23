import {
	ALL_FORMATS,
	BlobSource,
	BufferTarget,
	Conversion,
	Input,
	Mp4OutputFormat,
	Output,
	canEncodeAudio,
	canEncodeVideo,
	WavOutputFormat,
	WebMOutputFormat,
} from "mediabunny";
import { ToolError } from "../core/errors";
import { toEven } from "../shared/math";
import type { ConvertRequest, Container, MediaProvider } from "./types";

const formats = {
	mp4: Mp4OutputFormat,
	webm: WebMOutputFormat,
	wav: WavOutputFormat,
};
const mimeTypes = { mp4: "video/mp4", webm: "video/webm", wav: "audio/wav" };
const open = (source: Blob) =>
	new Input({ source: new BlobSource(source), formats: ALL_FORMATS });

const codecs = {
	mp4: { video: ["avc"], audio: ["aac"] },
	webm: { video: ["vp9", "vp8", "av1"], audio: ["opus", "vorbis"] },
	wav: { video: [], audio: ["pcm-s16", "pcm-s24", "pcm-f32", "pcm-u8"] },
} as const;

const names: Record<string, string> = {
	avc: "H.264",
	aac: "AAC",
	vp9: "VP9",
	opus: "Opus",
	"pcm-s16": "PCM",
};

function choose<T extends string>(
	source: string | null,
	allowed: readonly T[],
	reencode: boolean,
): T {
	const match = allowed.find(
		(codec) => codec === source && !(reencode && codec === "vorbis"),
	);
	return match ?? allowed[0]!;
}

const unavailable = (codec: string, container: Container) =>
	`This browser cannot encode ${names[codec] ?? codec} with these settings, which ${container.toUpperCase()} output needs. ${
		container === "mp4"
			? "Choose WebM, try an audio bitrate of 96-192 kbps, or use Chrome or Edge on Windows or macOS."
			: "Try different settings or another browser."
	}`;

async function plan(input: Input, request: ConvertRequest) {
	const { container, trim } = request;
	const videoTrack =
		container === "wav" ? null : await input.getPrimaryVideoTrack();
	const audioTrack = request.audio?.discard
		? null
		: await input.getPrimaryAudioTrack();
	let video: Parameters<typeof Conversion.init>[0]["video"] = {
		discard: true,
	};
	let audio: Parameters<typeof Conversion.init>[0]["audio"] = request.audio;
	let problem: string | undefined;

	if (videoTrack && !request.video?.discard) {
		const source = await videoTrack.getCodec();
		const sourceWidth = await videoTrack.getDisplayWidth();
		const sourceHeight = await videoTrack.getDisplayHeight();
		let { width, height } = request.video ?? {};
		if (!width && !height && (sourceWidth % 2 || sourceHeight % 2)) {
			width = toEven(sourceWidth);
			height = toEven(sourceHeight);
		}
		const bitrate = request.video?.bitrate;
		const reencode = Boolean(bitrate || width || height || trim?.start);
		const codec = choose(
			source,
			codecs[container as "mp4" | "webm"].video,
			reencode,
		);
		if (reencode || codec !== source) {
			const outputWidth = width ?? sourceWidth;
			const size = {
				width: toEven(outputWidth),
				height: toEven(
					height ?? (outputWidth * sourceHeight) / sourceWidth,
				),
			};
			if (!(await canEncodeVideo(codec, { ...size, bitrate })))
				problem = unavailable(codec, container);
		}
		video = {
			codec,
			bitrate,
			width,
			height,
			...(width && height ? { fit: "contain" as const } : {}),
		};
	}

	if (audioTrack) {
		const source = await audioTrack.getCodec();
		const bitrate = request.audio?.bitrate;
		const codec = choose(source, codecs[container].audio, Boolean(bitrate));
		if (bitrate || codec !== source) {
			const settings = {
				numberOfChannels: await audioTrack.getNumberOfChannels(),
				sampleRate: await audioTrack.getSampleRate(),
				bitrate,
			};
			if (!(await canEncodeAudio(codec, settings)))
				problem ??= unavailable(codec, container);
		}
		audio = { codec, bitrate };
	}

	return { video, audio, problem };
}

async function prepare(request: ConvertRequest) {
	const input = open(request.source);
	try {
		const target = new BufferTarget();
		const output = new Output({
			format: new formats[request.container](),
			target,
		});
		const { video, audio, problem } = await plan(input, request);
		if (problem) throw new ToolError("unsupported", problem);
		const conversion = await Conversion.init({
			input,
			output,
			trim: request.trim,
			video,
			audio,
			showWarnings: false,
		});
		const lost = conversion.discardedTracks.filter(
			(entry) => entry.reason !== "discarded_by_user",
		);
		if (!conversion.isValid || lost.length) {
			const reasons = lost
				.map((entry) => entry.reason.replace(/_/g, " "))
				.join(", ");
			throw new ToolError(
				"unsupported",
				`This file cannot be exported as ${request.container.toUpperCase()}: ${reasons || "no usable tracks"}`,
			);
		}
		return { input, target, conversion };
	} catch (error) {
		input.dispose();
		throw error;
	}
}

export const mediabunnyProvider: MediaProvider = {
	id: "mediabunny",
	async canProbe(source) {
		const input = open(source);
		return input.canRead().finally(() => input.dispose());
	},
	async findProblem(request) {
		if (!(await this.canProbe(request.source)))
			return "This file format is not supported";
		try {
			const { input } = await prepare(request);
			input.dispose();
		} catch (error) {
			if (error instanceof ToolError) return error.message;
			throw error;
		}
	},
	async probe(source) {
		const input = open(source);
		try {
			const video = await input.getPrimaryVideoTrack();
			const audio = await input.getPrimaryAudioTrack();
			return {
				duration: await input.computeDuration(),
				video: video
					? {
							codec: await video.getCodec(),
							width: await video.getDisplayWidth(),
							height: await video.getDisplayHeight(),
						}
					: undefined,
				audio: audio
					? {
							codec: await audio.getCodec(),
							sampleRate: await audio.getSampleRate(),
							channels: await audio.getNumberOfChannels(),
						}
					: undefined,
			};
		} finally {
			input.dispose();
		}
	},
	async convert(request, controls = {}) {
		const { input, target, conversion } = await prepare(request);
		const cancel = () => void conversion.cancel();
		try {
			controls.signal?.throwIfAborted();
			controls.signal?.addEventListener("abort", cancel, { once: true });
			conversion.onProgress = (fraction) => controls.progress?.(fraction);
			await conversion.execute();
			if (!target.buffer)
				throw new ToolError("failed", "No output was produced");
			return new Blob([target.buffer], {
				type: mimeTypes[request.container],
			});
		} finally {
			controls.signal?.removeEventListener("abort", cancel);
			input.dispose();
		}
	},
};
