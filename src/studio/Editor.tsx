"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { backgrounds, drawScene, layout, outputSize, type Aspect, type Look, type Zoom } from "./scene";
import { Timeline, type Tracks } from "./Timeline";
import { focus, Icon, IconButton, Range, Switch } from "./ui";
import { Mark } from "../app/components/Mark";

const card = "rounded-[20px] border border-white/[0.08] bg-[#131317]";
const well = "space-y-3 rounded-xl border border-white/[0.05] bg-[#1A1A20] p-3.5";
const pill = `flex items-center gap-1.5 rounded-full border border-white/10 bg-[#1C1C22] px-4 py-1.5 hover:bg-[#26262e] ${focus}`;
const glass = "flex items-center gap-1 rounded-full border border-white/10 bg-black/50 px-2 py-1 backdrop-blur-md";
const primary = `flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 font-medium text-black hover:bg-white/85 disabled:opacity-40 ${focus}`;
const shell = "bg-[#0A0A0C] font-['Inter_Tight_Variable',system-ui,sans-serif] text-sm text-white [color-scheme:dark]";
const aspects: Aspect[] = ["16:9", "9:16", "1:1", "4:3"];

interface Exported {
	url: string;
	name: string;
	note?: string;
}

const clock = (seconds: number) =>
	`${String(Math.floor(seconds / 60)).padStart(2, "0")}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
const round = (value: number) => Math.round(value * 10) / 10;

export function Editor() {
	const [file, setFile] = useState<File>();
	const [url, setUrl] = useState<string | undefined>(undefined);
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
	const [name, setName] = useState("");
	const [rate, setRate] = useState(1);
	const [view, setView] = useState(1);
	const [tracks, setTracks] = useState<Tracks>({ videoLocked: false, videoHidden: false, muted: false, zoomLocked: false, zoomHidden: false });
	const video = useRef<HTMLVideoElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const worker = useRef<Worker>(null);
	const stopRecording = useRef<() => Promise<void>>(null);
	const nextId = useRef(1);
	const sourceUrl = useRef<string | undefined>(undefined);
	const [width, canvasHeight] = outputSize(aspect, 720);

	useEffect(
		() => () => {
			worker.current?.terminate();
			if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
		},
		[],
	);

	useEffect(() => {
		if (video.current) video.current.playbackRate = rate;
	}, [rate, url, duration]);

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
							{
							if (!tracks.videoHidden) ctx.drawImage(player, x, y, w, h);
						},
					},
					player.currentTime,
					look,
					tracks.zoomHidden ? [] : zooms,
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
	}, [duration, look, zooms, trim, aspect, tracks]);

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
		if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
		const source = URL.createObjectURL(picked);
		sourceUrl.current = source;
		setUrl(source);
		setFile(picked);
		setName(picked.name);
		setView(1);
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
		if (tracks.zoomLocked) return;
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
		if (selected === undefined || !player || tracks.zoomLocked) return;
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
					name: `${name.replace(/\.[^.]+$/, "") || "recording"}-demo.${data.container}`,
					note: data.note,
				});
			} else finish(data.message);
		};
		next.onerror = () =>
			finish(
				"The export worker crashed. The recording may be too large for this browser.",
			);
		next.postMessage({ file, aspect, height, look, zooms: tracks.zoomHidden ? [] : zooms, trim });
		worker.current = next;
	}

	const logo = (
		<Link href="/" aria-label="Monocular home" className={`flex items-center gap-2 rounded-lg text-lg font-bold tracking-tight ${focus}`}>
			<span className="text-violet-400"><Mark size={24} /></span> Monocular
		</Link>
	);

	if (!file)
		return (
			<div className={`grid h-screen place-items-center p-3 ${shell}`}>
				<div className="flex flex-col items-center gap-4">
					{logo}
					<label className={`grid max-w-[90vw] cursor-pointer place-items-center gap-2 border-dashed px-16 py-14 text-center transition hover:bg-[#1A1A20] focus-within:ring-2 focus-within:ring-violet-400 ${card}`}
						onDragOver={(e) => e.preventDefault()}
						onDrop={(e) => { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
						<strong className="text-2xl tracking-tight">Drop a screen recording</strong>
						<span className="text-white/50">MP4, MOV or WebM. It never leaves your device.</span>
						<input type="file" accept="video/*" className="sr-only" onChange={(e) => open(e.target.files?.[0])} />
					</label>
					<button type="button" className={primary} onClick={() => void (recording ? stopRecording.current?.() : record())}>
						{recording ? "Stop recording" : "Or record your screen"}
					</button>
					{message && <p role="alert" className="text-red-400">{message}</p>}
				</div>
			</div>
		);

	const active = zooms.find((zoom) => zoom.id === selected);
	const seek = (t: number) => {
		if (video.current) video.current.currentTime = Math.min(duration, Math.max(0, t));
	};
	const patchLook = (patch: Partial<Look>) => setLook({ ...look, ...patch });
	const custom = look.background.startsWith("#");
	const ring = "ring-2 ring-white ring-offset-2 ring-offset-[#1A1A20]";

	return (
		<div className={`flex h-screen flex-col gap-3 overflow-hidden p-3 ${shell}`}>
			<header className="flex h-12 shrink-0 items-center justify-between gap-3 px-2">
				{logo}
				<div className="hidden min-w-0 items-center gap-2 rounded-full border border-white/10 bg-[#131317] px-4 py-1.5 lg:flex">
					<span className="text-white/50">Projects /</span>
					<input aria-label="File name" value={name} size={Math.min(32, Math.max(8, name.length))}
						onChange={(e) => setName(e.target.value)}
						onBlur={() => !name.trim() && setName(file.name)}
						onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
						className={`min-w-0 rounded bg-transparent ${focus}`} />
					<Icon name="edit" className="size-3.5 shrink-0 text-white/50" />
					<span className="ml-2 flex items-center gap-1.5 text-xs text-white/50"><i className="size-1.5 rounded-full bg-emerald-400" /> Saved</span>
				</div>
				<div className="flex items-center gap-2">
					<select aria-label="Quality" value={height} onChange={(e) => setHeight(Number(e.target.value) as 1080 | 720)} className={pill}>
						<option value={1080}>1080p</option>
						<option value={720}>720p</option>
					</select>
					<button type="button" className={pill} onClick={() => {
						if (sourceUrl.current) URL.revokeObjectURL(sourceUrl.current);
						sourceUrl.current = undefined;
						setUrl(undefined);
						setFile(undefined);
						setResult(undefined);
					}}>
						<Icon name="plus" /> New
					</button>
					{exporting ? (
						<>
							<progress value={progress} className="h-1.5 w-24 accent-violet-500" />
							<button type="button" className={pill} onClick={() => { worker.current?.terminate(); setExporting(false); }}>Cancel</button>
						</>
					) : (
						<button type="button" className={primary} onClick={exportVideo} disabled={trim.end <= trim.start}>
							<Icon name="upload" /> Export
						</button>
					)}
				</div>
			</header>

			<div className="flex min-h-0 flex-1 gap-3">
				<main className={`relative min-w-0 flex-1 overflow-hidden bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:18px_18px] ${card}`}>
					<video ref={video} src={url} playsInline hidden preload="auto" muted={tracks.muted}
						onLoadedData={(e) => { if (e.currentTarget.currentTime === 0) e.currentTarget.currentTime = 0.01; }}
						onPlay={() => setPlaying(true)}
						onPause={() => setPlaying(false)}
						onLoadedMetadata={(e) => {
							const d = e.currentTarget.duration;
							setDuration(d);
							setTrim({ start: 0, end: round(d) });
							setPps(Math.min(120, Math.max(10, (window.innerWidth - 270) / d)));
						}} />
					<div className="absolute inset-x-5 bottom-16 top-5 flex items-center justify-center overflow-hidden">
						<canvas ref={canvas} width={width} height={canvasHeight} onClick={pickFocus}
							aria-label="Preview. With a zoom selected, click to choose where it zooms."
							style={{ transform: `scale(${view})` }}
							className={`max-h-full min-h-0 min-w-0 max-w-full rounded-xl bg-black transition-transform ${active ? "cursor-crosshair" : ""}`} />
					</div>

					<div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
						<select aria-label="Aspect ratio" value={aspect} onChange={(e) => setAspect(e.target.value as Aspect)} className={`${glass} h-9 ${focus}`}>
							{aspects.map((a) => <option key={a}>{a}</option>)}
						</select>
						<div className={`${glass} min-w-0 max-w-[480px] flex-1`}>
							<IconButton icon="back" label="Back 5 seconds" onClick={() => seek(time - 5)} disabled={!duration} />
							<IconButton icon={playing ? "pause" : "play"} label={playing ? "Pause" : "Play"} onClick={toggle} disabled={!duration} />
							<IconButton icon="forward" label="Forward 5 seconds" onClick={() => seek(time + 5)} disabled={!duration} />
							<Range label="Seek" value={time} min={0} max={duration} step={0.01} onChange={seek} className="mx-2 min-w-0 flex-1" />
							<span className="whitespace-nowrap pr-2 font-mono text-xs tabular-nums">{clock(time)} <span className="text-white/40">/ {clock(duration)}</span></span>
						</div>
						<div className={glass}>
							<IconButton icon="zoomIn" label="Zoom in canvas" onClick={() => setView((v) => Math.min(2, v + 0.25))} />
							<IconButton icon="zoomOut" label="Zoom out canvas" onClick={() => setView((v) => Math.max(0.5, v - 0.25))} />
							<IconButton icon="fit" label="Fit to screen" onClick={() => setView(1)} />
						</div>
					</div>

					{(message || result) && (
						<div className="absolute right-3 top-3 z-10 flex max-w-[320px] flex-col gap-2 rounded-xl border border-white/10 bg-[#1C1C22] p-3 shadow-2xl">
							{message && <p role="alert" className="text-red-400">{message}</p>}
							{result && (
								<>
									<video src={result.url} controls className="max-h-32 rounded-lg" />
									<a href={result.url} download={result.name} className={`break-all font-semibold text-violet-300 hover:underline ${focus}`}>Download {result.name}</a>
									{result.note && <span className="text-xs text-white/50">{result.note}</span>}
								</>
							)}
						</div>
					)}
				</main>

				<aside className={`hidden w-[320px] shrink-0 space-y-3 overflow-y-auto p-3 md:block ${card}`}>
					<h2 className="px-1 py-1 text-base font-semibold">Canvas &amp; Frame</h2>
					<section className={well}>
						<h3 className="font-medium">Background</h3>
						<div className="flex justify-between">
							{Object.entries(backgrounds).map(([key, [a, b]]) => (
								<button type="button" key={key} aria-label={key} title={key} aria-pressed={look.background === key}
									style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}
									onClick={() => patchLook({ background: key })}
									className={`size-8 rounded-lg border border-white/10 hover:scale-105 ${focus} ${look.background === key ? ring : ""}`} />
							))}
							<label title="Custom colour" style={{ backgroundColor: custom ? look.background : undefined }}
								className={`relative grid size-8 cursor-pointer place-items-center rounded-lg border border-dashed border-white/25 focus-within:ring-2 focus-within:ring-violet-400 ${custom ? ring : ""}`}>
								<Icon name="plus" />
								<input type="color" aria-label="Custom colour" value={custom ? look.background : "#6366f1"} onChange={(e) => patchLook({ background: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" />
							</label>
						</div>
					</section>
					<section className={well}>
						<h3 className="font-medium">Layout</h3>
						{([["Padding", "padding", 0.2, 0.005], ["Corner radius", "radius", 0.05, 0.002]] as const).map(([label, key, max, step]) => (
							<div key={key} className="space-y-2">
								<div className="flex justify-between text-white/70">
									{label}
									<span className="rounded-md bg-white/[0.07] px-2 text-xs tabular-nums leading-5">{Math.round(look[key] * height)}px</span>
								</div>
								<Range label={label} value={look[key]} min={0} max={max} step={step} onChange={(v) => patchLook({ [key]: v })} />
							</div>
						))}
					</section>
					<section className={well}>
						<h3 className="font-medium">Frame options</h3>
						<Switch label="Shadow" checked={look.shadow} onChange={(shadow) => patchLook({ shadow })} />
						<Switch label="Window bar" checked={look.frame} onChange={(frame) => patchLook({ frame })} />
						<div className="text-white/70">Aspect ratio</div>
						<div className="grid grid-cols-4 rounded-lg bg-black/30 p-1">
							{aspects.map((a) => (
								<button type="button" key={a} aria-pressed={aspect === a} onClick={() => setAspect(a)}
									className={`rounded-md py-1 text-xs text-white/55 hover:text-white aria-pressed:bg-white/15 aria-pressed:text-white ${focus}`}>{a}</button>
							))}
						</div>
					</section>
					<section className={well}>
						<div className="flex items-center justify-between">
							<h3 className="font-medium">Zoom &amp; Camera</h3>
							<button type="button" onClick={() => addZoom()} disabled={!duration || tracks.zoomLocked} className={`${pill} !px-3 !py-1 text-xs disabled:opacity-40`}>
								<Icon name="plus" className="size-3.5" /> Add zoom
							</button>
						</div>
						{active ? (
							<fieldset disabled={tracks.zoomLocked} className="space-y-3 disabled:opacity-50">
								<div className="grid grid-cols-2 gap-2">
									{(["start", "end"] as const).map((key) => (
										<label key={key} className="text-xs capitalize text-white/50">
											{key} (s)
											<input type="number" step={0.1} aria-label={`Zoom ${key}`} value={active[key]} onChange={(e) => patchZoom(active.id, { [key]: Number(e.target.value) })}
												className={`mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-sm text-white ${focus}`} />
										</label>
									))}
								</div>
								<div className="flex justify-between text-white/70">Strength <span className="tabular-nums">{active.scale.toFixed(1)}x</span></div>
								<Range label="Zoom strength" value={active.scale} min={1.2} max={4} step={0.1} onChange={(scale) => patchZoom(active.id, { scale })} />
								<p className="text-xs text-white/50">Click the preview to choose where it zooms.</p>
								<button type="button" className={`text-xs text-red-400 hover:text-red-300 ${focus}`}
									onClick={() => { setZooms((all) => all.filter((zoom) => zoom.id !== active.id)); setSelected(undefined); }}>Delete zoom</button>
							</fieldset>
						) : (
							<p className="text-xs text-white/50">Double-click the zoom track or press “Add zoom”, then select a block to edit it.</p>
						)}
					</section>
				</aside>
			</div>

			<section className={`flex h-[190px] shrink-0 flex-col overflow-hidden ${card}`}>
				{duration > 0 && (
					<Timeline duration={duration} time={time} trim={trim} zooms={zooms} selected={selected} pps={pps} name={name} url={url} tracks={tracks}
						onToggle={(key) => setTracks((t) => ({ ...t, [key]: !t[key] }))}
						onSeek={seek} onTrim={setTrim} onZoom={patchZoom} onSelect={setSelected} onAdd={addZoom}
						corner={<>
							<button type="button" title="Preview playback speed" onClick={() => setRate((r) => (r === 2 ? 0.5 : r === 0.5 ? 1 : r + 0.5))}
								className={`whitespace-nowrap rounded-full bg-white/[0.07] px-2 py-1 hover:bg-white/15 ${focus}`}>
								Speed <b className="tabular-nums text-white">{rate.toFixed(1)}X</b>
							</button>
							<Range label="Timeline zoom" value={pps} min={10} max={200} step={1} onChange={setPps} className="w-16" />
						</>} />
				)}
			</section>
		</div>
	);
}