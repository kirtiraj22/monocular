"use client";

import { useRef, useState } from "react";

interface UseScreenRecorderOptions {
	onRecorded: (file: File) => void;
	setMessage: (message: string | undefined) => void;
}

export function useScreenRecorder({
	onRecorded,
	setMessage,
}: UseScreenRecorderOptions) {
	const [recording, setRecording] = useState(false);
	const stopRecording = useRef<() => Promise<void>>(null);

	async function record() {
		try {
			setMessage(undefined);
			const {
				BufferTarget,
				MediaStreamAudioTrackSource,
				MediaStreamVideoTrackSource,
				Output,
				WebMOutputFormat,
			} = await import("mediabunny");
			const stream = await navigator.mediaDevices.getDisplayMedia({
				video: { frameRate: 30 },
				audio: true,
			});
			const [videoTrack] = stream.getVideoTracks();
			const audioTrack = stream.getAudioTracks()[0];
			if (!videoTrack) throw new Error("No screen was shared.");
			const target = new BufferTarget();
			const output = new Output({
				format: new WebMOutputFormat(),
				target,
			});
			output.addVideoTrack(
				new MediaStreamVideoTrackSource(videoTrack, {
					codec: "vp9",
					bitrate: 8_000_000,
				}),
			);
			if (audioTrack)
				output.addAudioTrack(
					new MediaStreamAudioTrackSource(audioTrack, {
						codec: "opus",
						bitrate: 128_000,
					}),
				);
			await output.start();
			let stopped = false;
			stopRecording.current = async () => {
				if (stopped) return;
				stopped = true;
				stream.getTracks().forEach((track) => track.stop());
				await output.finalize();
				setRecording(false);
				onRecorded(
					new File([target.buffer!], "screen-recording.webm", {
						type: "video/webm",
					}),
				);
			};
			videoTrack.onended = () => void stopRecording.current?.();
			setRecording(true);
		} catch (error) {
			setRecording(false);
			setMessage(error instanceof Error ? error.message : String(error));
		}
	}

	return { recording, record, stopRecording };
}
