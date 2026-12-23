import {
	ALL_FORMATS,
	BlobSource,
	CanvasSink,
	EncodedPacketSink,
	Input,
} from "mediabunny";
import { ToolError } from "../core/errors";
import type { Frame, MediaEngine } from "./types";

async function withVideo<T>(
	source: Blob,
	work: (
		track: NonNullable<Awaited<ReturnType<Input["getPrimaryVideoTrack"]>>>,
	) => Promise<T>,
) {
	const input = new Input({
		source: new BlobSource(source),
		formats: ALL_FORMATS,
	});
	try {
		const track = await input.getPrimaryVideoTrack();
		if (!track)
			throw new ToolError(
				"invalid-input",
				"This file has no video track",
			);
		return await work(track);
	} finally {
		input.dispose();
	}
}

export const frameOperations: Pick<MediaEngine, "extractFrames" | "frameRate"> =
	{
		extractFrames: ({ source, timestamps, type, width }, controls = {}) =>
			withVideo(source, async (track) => {
				if (!(await track.canDecode()))
					throw new ToolError(
						"unsupported",
						`This browser cannot decode the ${(await track.getCodec()) ?? "unknown"} video codec`,
					);
				const first = await track.getFirstTimestamp();
				const sink = new CanvasSink(track, { width, poolSize: 1 });
				const frames: Frame[] = [];
				let index = 0;
				let bytes = 0;
				for await (const wrapped of sink.canvasesAtTimestamps(
					timestamps.map((time) => Math.max(time, first)),
				)) {
					controls.signal?.throwIfAborted();
					const time = timestamps[index++]!;
					if (wrapped) {
						const canvas = wrapped.canvas as OffscreenCanvas;
						const blob = await canvas.convertToBlob({
							type,
							quality: 0.92,
						});
						if (blob.type !== type)
							throw new ToolError(
								"unsupported",
								`This browser cannot save ${type} images`,
							);
						bytes += blob.size;
						if (bytes > 500_000_000)
							throw new ToolError(
								"failed",
								"Output exceeds 500 MB. Use JPEG, a smaller width or fewer frames.",
							);
						frames.push({ time, blob });
					}
					controls.progress?.(index / timestamps.length);
				}
				if (!frames.length)
					throw new ToolError("failed", "No frames could be read");
				return frames;
			}),

		frameRate: (source, controls = {}) =>
			withVideo(source, async (track) => {
				const times: number[] = [];
				for await (const packet of new EncodedPacketSink(track).packets(
					undefined,
					undefined,
					{ metadataOnly: true },
				)) {
					controls.signal?.throwIfAborted();
					times.push(packet.timestamp);
					if (times.length >= 616) break;
				}
				times.sort((a, b) => a - b);
				if (times.length >= 616) times.length = 600;
				const gaps = times
					.slice(1)
					.map((time, i) => time - times[i]!)
					.filter((gap) => gap > 0)
					.sort((a, b) => a - b);
				if (!gaps.length)
					throw new ToolError(
						"invalid-input",
						"Not enough frames to measure the frame rate",
					);
				const shortest = gaps[0]!;
				const longest = gaps[gaps.length - 1]!;
				const median = gaps[Math.floor(gaps.length / 2)]!;
				const round = (value: number) =>
					Math.round(value * 1000) / 1000;
				return {
					fps: round(
						gaps.length / (times[times.length - 1]! - times[0]!),
					),
					variable:
						longest - shortest > Math.max(0.0015, median * 0.1),
					minFps: round(1 / longest),
					maxFps: round(1 / shortest),
					sampledFrames: times.length,
				};
			}),
	};
