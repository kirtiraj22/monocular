"use client";

import { useEffect, useRef, useState } from "react";
import "../tighten/tighten.css";
import "../clips/clips.css";
import "./studio.css";
import {
	backgrounds,
	drawScene,
	layout,
	outputSize,
	type Aspect,
	type Look,
	type Zoom,
} from "./scene";

interface Exported {
	url: string;
	name: string;
	note?: string;
}

const clock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
const round = (value: number) => Math.round(value * 10) / 10;

export function DemoStudio() {
	const [file, setFile] = useState<File>();
	const [url, setUrl] = useState<string>();
	const [duration, setDuration] = useState(0);
	const [look, setLook] = useState<Look>({
		background: "Violet",
		padding: 0.08,
		radius: 0.02,
		shadow: true,
		frame: false,
	});
	const [aspect, setAspect] = useState<Aspect>("16:9");
	const [height, setHeight] = useState<1080 | 720>(1080);
	const [zooms, setZooms] = useState<Zoom[]>([]);
	const [selected, setSelected] = useState<number>();
	const [trim, setTrim] = useState({ start: 0, end: 0 });
	const [time, setTime] = useState(0);
	const [playing, setPlaying] = useState(false);
	const [recording, setRecording] = useState(false);
	const [exporting, setExporting] = useState(false);
	const [progress, setProgress] = useState(0);
	const [result, setResult] = useState<Exported>();
	const [message, setMessage] = useState<string>();
	const video = useRef<HTMLVideoElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const worker = useRef<Worker>(null);
	const stopRecording = useRef<() => Promise<void>>(null);
	const nextId = useRef(1);
	const [width, canvasHeight] = outputSize(aspect, 720);

	useEffect(() => {
		if (!file) return;
		const source = URL.createObjectURL(file);
		setUrl(source);
		return () => URL.revokeObjectURL(source);
	}, [file]);

	useEffect(() => () => worker.current?.terminate(), []);

	useEffect(() => {
		if (!duration) return;
		let frame = 0;
		const tick = () => {
			const player = video.current;
			const element = canvas.current;
			if (player && element && player.videoWidth) {
				drawScene(
					element.getContext("2d")!,
					element.width,
					element.height,
					{
						width: player.videoWidth,
						height: player.videoHeight,
						draw: (ctx, x, y, w, h) =>
							ctx.drawImage(player, x, y, w, h),
					},
					player.currentTime,
					look,
					zooms,
				);
				if (!player.paused && player.currentTime >= trim.end) {
					player.pause();
					player.currentTime = trim.start;
				}
				setTime((current) =>
					Math.abs(current - player.currentTime) > 0.1
						? player.currentTime
						: current,
				);
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [duration, look, zooms, trim, aspect]);

	function open(picked?: File) {
		if (!picked) return;
		setFile(picked);
		setZooms([]);
		setSelected(undefined);
		setResult(undefined);
		setMessage(undefined);
		setDuration(0);
	}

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
				open(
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

	function addZoom() {
		const start = round(video.current?.currentTime ?? 0);
		const id = nextId.current++;
		setZooms((all) => [
			...all,
			{
				id,
				start,
				end: Math.min(round(trim.end), round(start + 2.5)),
				scale: 2,
				x: 0.5,
				y: 0.5,
			},
		]);
		setSelected(id);
	}

	const patchZoom = (id: number, patch: Partial<Zoom>) =>
		setZooms((all) =>
			all.map((zoom) => (zoom.id === id ? { ...zoom, ...patch } : zoom)),
		);

	function pickFocus(event: React.MouseEvent<HTMLCanvasElement>) {
		const player = video.current;
		if (selected === undefined || !player) return;
		const bounds = event.currentTarget.getBoundingClientRect();
		const box = layout(
			width,
			canvasHeight,
			{ width: player.videoWidth, height: player.videoHeight },
			look,
		);
		const x = ((event.clientX - bounds.left) / bounds.width) * width;
		const y = ((event.clientY - bounds.top) / bounds.height) * canvasHeight;
		patchZoom(selected, {
			x: Math.min(1, Math.max(0, (x - box.x) / box.w)),
			y: Math.min(1, Math.max(0, (y - box.y) / box.h)),
		});
	}

	function toggle() {
		const player = video.current;
		if (!player) return;
		if (player.paused) {
			if (
				player.currentTime < trim.start ||
				player.currentTime >= trim.end
			)
				player.currentTime = trim.start;
			void player.play();
		} else player.pause();
	}

	function exportVideo() {
		if (!file) return;
		worker.current?.terminate();
		setExporting(true);
		setProgress(0);
		setResult(undefined);
		setMessage(undefined);
		const next = new Worker(
			new URL("./export.worker.ts", import.meta.url),
			{ type: "module" },
		);
		const finish = (error?: string) => {
			next.terminate();
			setExporting(false);
			if (error) setMessage(error);
		};
		next.onmessage = ({ data }) => {
			if (data.type === "progress") setProgress(data.value);
			else if (data.type === "done") {
				finish();
				setResult({
					url: URL.createObjectURL(data.blob),
					name: `${file.name.replace(/\.[^.]+$/, "")}-demo.${data.container}`,
					note: data.note,
				});
			} else finish(data.message);
		};
		next.onerror = () =>
			finish(
				"The export worker crashed. The recording may be too large for this browser.",
			);
		next.postMessage({ file, aspect, height, look, zooms, trim });
		worker.current = next;
	}

	if (!file)
		return (
			<div className="tt">
				<label
					className="tt-drop"
					onDragOver={(e) => e.preventDefault()}
					onDrop={(e) => {
						e.preventDefault();
						open(e.dataTransfer.files[0]);
					}}
				>
					<strong>Drop a screen recording</strong>
					<span>MP4, MOV or WebM. It never leaves your device.</span>
					<input
						type="file"
						accept="video/*"
						onChange={(e) => open(e.target.files?.[0])}
					/>
				</label>
				<div className="tt-actions">
					{recording ? (
						<button
							className="primary"
							onClick={() => void stopRecording.current?.()}
						>
							Stop recording
						</button>
					) : (
						<button onClick={() => void record()}>
							Or record your screen
						</button>
					)}
				</div>
				{message && (
					<p className="tt-error" role="alert">
						{message}
					</p>
				)}
			</div>
		);

	const active = zooms.find((zoom) => zoom.id === selected);
	return (
		<div className="ds">
			<div className="ds-main">
				<video
					ref={video}
					src={url}
					playsInline
					muted={false}
					hidden
					onPlay={() => setPlaying(true)}
					onPause={() => setPlaying(false)}
					onLoadedMetadata={(e) => {
						setDuration(e.currentTarget.duration);
						setTrim({
							start: 0,
							end: round(e.currentTarget.duration),
						});
					}}
				/>
				<canvas
					ref={canvas}
					className="ds-canvas"
					width={width}
					height={canvasHeight}
					onClick={pickFocus}
					aria-label="Preview. With a zoom selected, click to choose where it zooms."
				/>
				<div className="tt-actions">
					<button
						className="primary"
						onClick={toggle}
						disabled={!duration}
					>
						{playing ? "Pause" : "Play"}
					</button>
					<input
						type="range"
						aria-label="Seek"
						min={0}
						max={duration || 1}
						step={0.05}
						value={time}
						style={{ flex: 1, padding: 0 }}
						onChange={(e) =>
							video.current &&
							(video.current.currentTime = Number(e.target.value))
						}
					/>
					<span className="tt-muted">
						{clock(time)} / {clock(duration)}
					</span>
				</div>
				{message && (
					<p className="tt-error" role="alert">
						{message}
					</p>
				)}
				{result && (
					<div className="tt-card">
						<video
							src={result.url}
							controls
							style={{
								width: "100%",
								maxHeight: 360,
								borderRadius: 10,
							}}
						/>
						<div className="tt-actions" style={{ marginTop: 8 }}>
							<a
								className="tt-link"
								href={result.url}
								download={result.name}
							>
								Download {result.name}
							</a>
							{result.note && (
								<span className="tt-muted">{result.note}</span>
							)}
						</div>
					</div>
				)}
			</div>
			<div className="ds-side">
				<div className="tt-card">
					<h3>Background</h3>
					<div className="ds-swatches">
						{Object.entries(backgrounds).map(([name, [a, b]]) => (
							<button
								key={name}
								className="ds-swatch"
								aria-label={name}
								aria-pressed={look.background === name}
								style={{
									background: `linear-gradient(135deg, ${a}, ${b})`,
								}}
								onClick={() =>
									setLook({ ...look, background: name })
								}
							/>
						))}
					</div>
					<label>
						Padding
						<input
							type="range"
							min={0}
							max={0.2}
							step={0.005}
							value={look.padding}
							onChange={(e) =>
								setLook({
									...look,
									padding: Number(e.target.value),
								})
							}
						/>
					</label>
					<label>
						Corner radius
						<input
							type="range"
							min={0}
							max={0.05}
							step={0.002}
							value={look.radius}
							onChange={(e) =>
								setLook({
									...look,
									radius: Number(e.target.value),
								})
							}
						/>
					</label>
					<label>
						<span>
							<input
								type="checkbox"
								checked={look.shadow}
								onChange={(e) =>
									setLook({
										...look,
										shadow: e.target.checked,
									})
								}
							/>{" "}
							Shadow
						</span>
					</label>
					<label>
						<span>
							<input
								type="checkbox"
								checked={look.frame}
								onChange={(e) =>
									setLook({
										...look,
										frame: e.target.checked,
									})
								}
							/>{" "}
							Window frame
						</span>
					</label>
					<label>
						Shape
						<select
							value={aspect}
							onChange={(e) =>
								setAspect(e.target.value as Aspect)
							}
						>
							<option>16:9</option>
							<option>1:1</option>
							<option>9:16</option>
						</select>
					</label>
				</div>
				<div className="tt-card">
					<h3>Zoom</h3>
					<button onClick={addZoom} disabled={!duration}>
						Add zoom at playhead
					</button>
					{zooms.map((zoom) => (
						<div
							className="ds-zoom"
							key={zoom.id}
							aria-current={zoom.id === selected}
							onClick={() => setSelected(zoom.id)}
						>
							<div className="cl-fields">
								<input
									type="number"
									step={0.1}
									aria-label="Zoom start"
									value={zoom.start}
									onChange={(e) =>
										patchZoom(zoom.id, {
											start: Number(e.target.value),
										})
									}
								/>
								<input
									type="number"
									step={0.1}
									aria-label="Zoom end"
									value={zoom.end}
									onChange={(e) =>
										patchZoom(zoom.id, {
											end: Number(e.target.value),
										})
									}
								/>
								<button
									onClick={() => {
										setZooms((all) =>
											all.filter(
												(item) => item.id !== zoom.id,
											),
										);
										setSelected(undefined);
									}}
								>
									Remove
								</button>
							</div>
							<label>
								Zoom {zoom.scale.toFixed(1)}x
								<input
									type="range"
									min={1.2}
									max={4}
									step={0.1}
									value={zoom.scale}
									onChange={(e) =>
										patchZoom(zoom.id, {
											scale: Number(e.target.value),
										})
									}
								/>
							</label>
						</div>
					))}
					<p className="tt-muted">
						{active
							? "Click the preview to choose where it zooms."
							: "Zooms ease in and out automatically."}
					</p>
				</div>
				<div className="tt-card">
					<h3>Trim</h3>
					<div className="cl-fields">
						<input
							type="number"
							step={0.1}
							aria-label="Trim start"
							value={trim.start}
							onChange={(e) =>
								setTrim({
									...trim,
									start: Number(e.target.value),
								})
							}
						/>
						<button
							onClick={() =>
								setTrim({
									...trim,
									start: round(
										video.current?.currentTime ?? 0,
									),
								})
							}
						>
							Start = playhead
						</button>
					</div>
					<div className="cl-fields" style={{ marginTop: 6 }}>
						<input
							type="number"
							step={0.1}
							aria-label="Trim end"
							value={trim.end}
							onChange={(e) =>
								setTrim({
									...trim,
									end: Number(e.target.value),
								})
							}
						/>
						<button
							onClick={() =>
								setTrim({
									...trim,
									end: round(video.current?.currentTime ?? 0),
								})
							}
						>
							End = playhead
						</button>
					</div>
				</div>
				<div className="tt-card tt-actions">
					<label className="tt-muted">
						Quality{" "}
						<select
							value={height}
							onChange={(e) =>
								setHeight(Number(e.target.value) as 1080 | 720)
							}
						>
							<option value={1080}>1080p</option>
							<option value={720}>720p</option>
						</select>
					</label>
					{exporting ? (
						<>
							<progress value={progress} />
							<button
								onClick={() => {
									worker.current?.terminate();
									setExporting(false);
								}}
							>
								Cancel
							</button>
						</>
					) : (
						<button
							className="primary"
							onClick={exportVideo}
							disabled={trim.end <= trim.start}
						>
							Export video
						</button>
					)}
					<button
						onClick={() => {
							setFile(undefined);
							setResult(undefined);
						}}
					>
						New recording
					</button>
				</div>
			</div>
		</div>
	);
}
