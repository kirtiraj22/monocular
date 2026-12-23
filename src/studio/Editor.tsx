"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./editor.css";
import {
	backgrounds,
	drawScene,
	layout,
	outputSize,
	type Aspect,
	type Look,
	type Zoom,
} from "./scene";
import { Timeline } from "./Timeline";
import { Mark } from "../app/components/Mark";

interface Exported {
	url: string;
	name: string;
	note?: string;
}

const clock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
const round = (value: number) => Math.round(value * 10) / 10;

export function Editor() {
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
	const [pps, setPps] = useState(60);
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
					Math.abs(current - player.currentTime) > 0.03
						? player.currentTime
						: current,
				);
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [duration, look, zooms, trim, aspect]);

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

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (
				event.code === "Space" &&
				!(
					event.target instanceof HTMLInputElement ||
					event.target instanceof HTMLSelectElement
				)
			) {
				event.preventDefault();
				toggle();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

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

	function addZoom(at = video.current?.currentTime ?? 0) {
		const start = round(Math.min(at, Math.max(0, trim.end - 0.5)));
		const id = nextId.current++;
		setZooms((all) => [
			...all,
			{
				id,
				start,
				end: Math.min(round(duration), round(start + 2.5)),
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
			<div className="ed ed-empty">
				<div style={{ display: "grid", gap: 16, placeItems: "center" }}>
					<Link className="ed-logo" href="/" aria-label="Monocular home">
						<Mark /> Monocular
					</Link>
					<label
						className="ed-drop"
						onDragOver={(e) => e.preventDefault()}
						onDrop={(e) => {
							e.preventDefault();
							open(e.dataTransfer.files[0]);
						}}
					>
						<strong>Drop a screen recording</strong>
						<span className="ed-muted">
							MP4, MOV or WebM. It never leaves your device.
						</span>
						<input
							type="file"
							accept="video/*"
							onChange={(e) => open(e.target.files?.[0])}
						/>
					</label>
					{recording ? (
						<button
							className="ed-cta"
							onClick={() => void stopRecording.current?.()}
						>
							Stop recording
						</button>
					) : (
						<button
							className="ed-cta"
							onClick={() => void record()}
						>
							Or record your screen
						</button>
					)}
					{message && (
						<p className="ed-error" role="alert">
							{message}
						</p>
					)}
				</div>
			</div>
		);

	const active = zooms.find((zoom) => zoom.id === selected);
	return (
		<div className="ed">
			<header className="ed-top">
				<Link className="ed-logo" href="/">
					<Mark /> Monocular
				</Link>
				<span className="ed-file">{file.name}</span>
				<div className="ed-right">
					<select
						aria-label="Quality"
						value={height}
						onChange={(e) =>
							setHeight(Number(e.target.value) as 1080 | 720)
						}
					>
						<option value={1080}>1080p</option>
						<option value={720}>720p</option>
					</select>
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
							className="ed-cta"
							onClick={exportVideo}
							disabled={trim.end <= trim.start}
						>
							Export
						</button>
					)}
					<button
						onClick={() => {
							setFile(undefined);
							setResult(undefined);
						}}
					>
						New
					</button>
				</div>
			</header>
			<div className="ed-main">
				<div className="ed-stage">
					<video
						ref={video}
						src={url}
						playsInline
						hidden
            preload="auto" onLoadedData={(e) => { if (e.currentTarget.currentTime === 0) e.currentTarget.currentTime = 0.01 }}
						onPlay={() => setPlaying(true)}
						onPause={() => setPlaying(false)}
						onLoadedMetadata={(e) => {
							const d = e.currentTarget.duration;
							setDuration(d);
							setTrim({ start: 0, end: round(d) });
							setPps(
								Math.min(
									120,
									Math.max(10, (window.innerWidth - 80) / d),
								),
							);
						}}
					/>
					<canvas
						ref={canvas}
						className="ed-canvas"
						width={width}
						height={canvasHeight}
						onClick={pickFocus}
						aria-label="Preview. With a zoom selected, click to choose where it zooms."
					/>
					{(message || result) && (
						<div className="ed-result">
							{message && (
								<p className="ed-error" role="alert">
									{message}
								</p>
							)}
							{result && (
								<>
									<video src={result.url} controls />
									<a href={result.url} download={result.name}>
										Download {result.name}
									</a>
									{result.note && (
										<span className="ed-muted">
											{result.note}
										</span>
									)}
								</>
							)}
						</div>
					)}
				</div>
				<aside className="ed-side">
					<div>
						<h3>Background</h3>
						<div className="ed-sw">
							{Object.entries(backgrounds).map(
								([name, [a, b]]) => (
									<button
										key={name}
										aria-label={name}
										aria-pressed={look.background === name}
										style={{
											background: `linear-gradient(135deg, ${a}, ${b})`,
										}}
										onClick={() =>
											setLook({
												...look,
												background: name,
											})
										}
									/>
								),
							)}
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
					</div>
					<div>
						<h3>Frame</h3>
						<div className="ed-row">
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
									Window bar
								</span>
							</label>
						</div>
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
					<div>
						<h3>Zoom</h3>
						{active ? (
							<>
								<div className="ed-row">
									<input
										type="number"
										step={0.1}
										aria-label="Zoom start"
										value={active.start}
										onChange={(e) =>
											patchZoom(active.id, {
												start: Number(e.target.value),
											})
										}
									/>
									<input
										type="number"
										step={0.1}
										aria-label="Zoom end"
										value={active.end}
										onChange={(e) =>
											patchZoom(active.id, {
												end: Number(e.target.value),
											})
										}
									/>
								</div>
								<label>
									Strength {active.scale.toFixed(1)}x
									<input
										type="range"
										min={1.2}
										max={4}
										step={0.1}
										value={active.scale}
										onChange={(e) =>
											patchZoom(active.id, {
												scale: Number(e.target.value),
											})
										}
									/>
								</label>
								<p className="ed-muted">
									Click the preview to choose where it zooms.
								</p>
								<button
									onClick={() => {
										setZooms((all) =>
											all.filter(
												(zoom) => zoom.id !== active.id,
											),
										);
										setSelected(undefined);
									}}
								>
									Delete zoom
								</button>
							</>
						) : (
							<p className="ed-muted">
								Double-click the zoom track, or press “Add
								zoom”, then select a block to edit it.
							</p>
						)}
					</div>
				</aside>
			</div>
			<section className="ed-timeline">
				<div className="ed-tools">
					<button
						className="ed-cta"
						onClick={toggle}
						disabled={!duration}
					>
						{playing ? "Pause" : "Play"}
					</button>
					<span className="ed-time">
						{clock(time)} / {clock(duration)}
					</span>
					<button onClick={() => addZoom()} disabled={!duration}>
						Add zoom
					</button>
					<span style={{ flex: 1 }} />
					<label className="ed-muted">
						Timeline zoom{" "}
						<input
							type="range"
							min={10}
							max={200}
							value={pps}
							onChange={(e) => setPps(Number(e.target.value))}
						/>
					</label>
				</div>
				{duration > 0 && (
					<Timeline
						duration={duration}
						time={time}
						trim={trim}
						zooms={zooms}
						selected={selected}
						pps={pps}
						onSeek={(t) =>
							video.current && (video.current.currentTime = t)
						}
						onTrim={setTrim}
						onZoom={patchZoom}
						onSelect={setSelected}
						onAdd={addZoom}
					/>
				)}
			</section>
		</div>
	);
}
