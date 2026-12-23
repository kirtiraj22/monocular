import {
	ALL_FORMATS,
	BlobSource,
	BufferTarget,
	Conversion,
	FlacOutputFormat,
	Input,
	Mp3OutputFormat,
	Mp4OutputFormat,
	OggOutputFormat,
	Output,
	WavOutputFormat,
	canEncodeAudio,
} from "mediabunny";
import { registerMp3Encoder } from "@mediabunny/mp3-encoder";
import { ToolError } from "../core/errors";
import type { MediaEngine } from "./types";

const targets = {
	mp3: { Format: Mp3OutputFormat, codec: "mp3", mime: "audio/mpeg" },
	wav: { Format: WavOutputFormat, codec: "pcm-s16", mime: "audio/wav" },
	m4a: { Format: Mp4OutputFormat, codec: "aac", mime: "audio/mp4" },
	ogg: { Format: OggOutputFormat, codec: "opus", mime: "audio/ogg" },
	flac: { Format: FlacOutputFormat, codec: "flac", mime: "audio/flac" },
} as const;

const mp3Rates = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
let mp3Registered = false;

export const audioOperations: Pick<MediaEngine, "convertAudio"> = {
	async convertAudio({ source, format, bitrate }, controls = {}) {
		const input = new Input({
			source: new BlobSource(source),
			formats: ALL_FORMATS,
		});
		try {
			const track = await input.getPrimaryAudioTrack();
			if (!track)
				throw new ToolError(
					"invalid-input",
					"This file has no audio track",
				);
			if (!(await track.canDecode()))
				throw new ToolError(
					"unsupported",
					`This browser cannot decode ${(await track.getCodec()) ?? "this audio codec"}`,
				);
			const { Format, codec, mime } = targets[format];
			if (
				codec === "mp3" &&
				!mp3Registered &&
				!(await canEncodeAudio("mp3"))
			) {
				registerMp3Encoder();
				mp3Registered = true;
			}
			const channels = await track.getNumberOfChannels();
			const rate = await track.getSampleRate();
			const numberOfChannels =
				codec === "mp3" || codec === "opus" || codec === "aac"
					? Math.min(channels, 2)
					: channels;
			const sampleRate =
				codec === "opus" ||
				(codec === "mp3" && !mp3Rates.includes(rate))
					? 48000
					: rate;
			const lossy =
				codec === "mp3" || codec === "opus" || codec === "aac";
			const copy = (await track.getCodec()) === codec && !lossy;
			const settings = {
				numberOfChannels,
				sampleRate,
				bitrate: lossy ? bitrate : undefined,
			};
			if (!copy && !(await canEncodeAudio(codec, settings)))
				throw new ToolError(
					"unsupported",
					`This browser cannot encode ${format.toUpperCase()} with these settings. Try MP3 or WAV.`,
				);
			const target = new BufferTarget();
			const output = new Output({ format: new Format(), target });
			const conversion = await Conversion.init({
				input,
				output,
				video: { discard: true },
				audio: { codec, ...settings },
				showWarnings: false,
			});
			if (!conversion.isValid)
				throw new ToolError(
					"unsupported",
					`This audio cannot be converted to ${format.toUpperCase()}`,
				);
			const cancel = () => void conversion.cancel();
			controls.signal?.addEventListener("abort", cancel, { once: true });
			conversion.onProgress = (fraction) => controls.progress?.(fraction);
			controls.signal?.throwIfAborted();
			await conversion.execute();
			return new Blob([target.buffer!], { type: mime });
		} finally {
			input.dispose();
		}
	},
};
