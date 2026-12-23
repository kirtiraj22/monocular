"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "./tighten.css";
import {
	findCuts,
	keepRanges,
	suggestThreshold,
	type Settings,
} from "./detect";

interface Analysis {
	duration: number;
	levels: Float32Array;
	hasVideo: boolean;
}

interface WorkerMessage {
	type: string;
	value: number;
	message: string;
	duration: number;
	levels: Float32Array;
	hasVideo: boolean;
	blob: Blob;
	container: string;
	note?: string;
}

interface Result {
	url: string;
	name: string;
	note?: string;
}

type Phase = "idle" | "analyzing" | "review" | "exporting" | "done";

const clock = (seconds: number) => {
	const total = Math.max(0, Math.round(seconds));
	const h = Math.floor(total / 3600);
	const mm = String(Math.floor((total % 3600) / 60)).padStart(h ? 2 : 1, "0");
	return `${h ? `${h}:` : ""}${mm}:${String(total % 60).padStart(2, "0")}`;
};

export function Tighten() {
	const [file, setFile] = useState<File>();
	const [phase, setPhase] = useState<Phase>("idle");
	const [progress, setProgress] = useState(0);
	const [error, setError] = useState<string>();
	const [analysis, setAnalysis] = useState<Analysis>();
	const [settings, setSettings] = useState<Settings>({
		thresholdDb: -40,
		minSilence: 0.4,
		padding: 0.08,
	});
	const [restored, setRestored] = useState<ReadonlySet<number>>(new Set());
	const [skipCuts, setSkipCuts] = useState(true);
	const [mediaUrl, setMediaUrl] = useState<string>();
	const [result, setResult] = useState<Result>();
	const [copied, setCopied] = useState(false);
	const worker = useRef<Worker>(null);
	const video = useRef<HTMLVideoElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const head = useRef<HTMLDivElement>(null);

	const cuts = useMemo(
		() =>
			analysis
				? findCuts(analysis.levels, analysis.duration, settings)
				: [],
		[analysis, settings],
	);
	const ranges = useMemo(
		() => (analysis ? keepRanges(cuts, restored, analysis.duration) : []),
		[analysis, cuts, restored],
	);
	const newDuration = ranges.reduce(
		(sum, [start, end]) => sum + end - start,
		0,
	);
	const saved = analysis ? analysis.duration - newDuration : 0;
	const summary = analysis
		? `Tighten removed ${clock(saved)} of dead air (${clock(analysis.duration)} → ${clock(newDuration)}). Processed in my browser, nothing uploaded.`
		: "";

	function start(message: object, onMessage: (data: WorkerMessage) => void) {
		worker.current?.terminate();
		const next = new Worker(new URL("./worker.ts", import.meta.url), {
			type: "module",
		});
		next.onmessage = ({ data }) =>
			data.type === "progress"
				? setProgress(data.value)
				: data.type === "error"
					? fail(data.message)
					: onMessage(data);
		next.onerror = () =>
			fail(
				"The processing worker crashed. The file may be too large for this browser.",
			);
		next.postMessage(message);
		worker.current = next;
	}

	function fail(message: string) {
		worker.current?.terminate();
		setError(message);
		setPhase(analysis ? "review" : "idle");
	}

	function open(picked?: File) {
		if (!picked) return;
		setError(undefined);
		setFile(picked);
		setAnalysis(undefined);
		setResult(undefined);
		setRestored(new Set());
		setProgress(0);
		setPhase("analyzing");
		start({ type: "analyze", file: picked }, (data) => {
			setAnalysis({
				duration: data.duration,
				levels: data.levels,
				hasVideo: data.hasVideo,
			});
			setSettings((current) => ({
				...current,
				thresholdDb: suggestThreshold(data.levels),
			}));
			setPhase("review");
		});
	}

	function exportFile() {
		if (!file) return;
		setError(undefined);
		setProgress(0);
		setPhase("exporting");
		start({ type: "export", file, ranges }, (data) => {
			const name =
				file.name.replace(/\.[^.]+$/, "") +
				"-tightened." +
				data.container;
			setResult({
				url: URL.createObjectURL(data.blob),
				name,
				note: data.note,
			});
			setPhase("done");
		});
	}

	function change(patch: Partial<Settings>) {
		setSettings((current) => ({ ...current, ...patch }));
		setRestored(new Set());
	}

	function toggle(id: number) {
		setRestored((current) => {
			const next = new Set(current);
			if (!next.delete(id)) next.add(id);
			return next;
		});
	}

	useEffect(() => {
		if (!file) return;
		const url = URL.createObjectURL(file);
		setMediaUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [file]);

	useEffect(() => () => worker.current?.terminate(), []);
	useEffect(
		() => () => (result ? URL.revokeObjectURL(result.url) : undefined),
		[result],
	);

	useEffect(() => {
		const element = canvas.current;
		if (!element || !analysis) return;
		const width = (element.width = element.clientWidth * devicePixelRatio);
		const height = (element.height =
			element.clientHeight * devicePixelRatio);
		const paint = element.getContext("2d")!;
		const accent = getComputedStyle(
			document.documentElement,
		).getPropertyValue("--accent");
		paint.clearRect(0, 0, width, height);
		paint.fillStyle = accent;
		const { levels, duration } = analysis;
		for (let x = 0; x < width; x++) {
			let peak = -120;
			for (
				let i = Math.floor((x / width) * levels.length);
				i <
				Math.max(
					Math.floor(((x + 1) / width) * levels.length),
					Math.floor((x / width) * levels.length) + 1,
				);
				i++
			)
				peak = Math.max(peak, levels[i] ?? -120);
			const bar = Math.max(1, Math.min(1, (peak + 70) / 70) * height);
			paint.fillRect(x, (height - bar) / 2, 1, bar);
		}
		for (const cut of cuts) {
			paint.fillStyle = restored.has(cut.id)
				? "rgba(120,120,120,0.15)"
				: "rgba(239,68,68,0.4)";
			paint.fillRect(
				(cut.start / duration) * width,
				0,
				((cut.end - cut.start) / duration) * width,
				height,
			);
		}
		paint.fillStyle = "rgba(128,128,128,0.9)";
		paint.fillRect(
			0,
			height - ((settings.thresholdDb + 70) / 70) * height,
			width,
			1,
		);
	}, [analysis, cuts, restored, settings.thresholdDb, phase]);

	useEffect(() => {
		if (!analysis) return;
		let frame = 0;
		const tick = () => {
			const player = video.current;
			if (player) {
				const time = player.currentTime;
				if (!player.paused && skipCuts) {
					const cut = cuts.find(
						(item) =>
							!restored.has(item.id) &&
							time >= item.start &&
							time < item.end,
					);
					if (cut) player.currentTime = cut.end;
				}
				if (head.current)
					head.current.style.left = `${(time / analysis.duration) * 100}%`;
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [analysis, cuts, restored, skipCuts]);

	function seek(event: React.MouseEvent<HTMLDivElement>) {
		if (!analysis || !video.current) return;
		const box = event.currentTarget.getBoundingClientRect();
		const time =
			((event.clientX - box.left) / box.width) * analysis.duration;
		const cut = cuts.find((item) => time >= item.start && time < item.end);
		if (cut) toggle(cut.id);
		else video.current.currentTime = time;
	}

	if (phase === "idle" || !file)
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
					<strong>Drop a video or audio file</strong>
					<span>
						MP4, MOV, WebM, MKV, MP3, WAV, M4A. It never leaves your
						device.
					</span>
					<input
						type="file"
						accept="video/*,audio/*,.mkv"
						onChange={(e) => open(e.target.files?.[0])}
					/>
				</label>
				{error && (
					<p className="tt-error" role="alert">
						{error}
					</p>
				)}
			</div>
		);

	if (phase === "analyzing")
		return (
			<div className="tt tt-card">
				<strong>Listening to {file.name}</strong>
				<progress value={progress} />
				{error && (
					<p className="tt-error" role="alert">
						{error}
					</p>
				)}
			</div>
		);

	return (
		<div className="tt">
			<div className="tt-card tt-stats">
				<span>
					{clock(analysis!.duration)} → {clock(newDuration)}
				</span>
				<small>
					{cuts.length - restored.size} cuts, {clock(saved)} removed (
					{Math.round((saved / analysis!.duration) * 100)}%)
				</small>
			</div>
			<div className="tt-stage">
				<div className="tt-card tt-player">
					<video ref={video} src={mediaUrl} controls playsInline />
				</div>
				<div className="tt-card">
					<div className="tt-wave" onClick={seek}>
						<canvas
							ref={canvas}
							aria-label="Waveform. Click a red region to keep it, or click elsewhere to seek."
						/>
						<div className="tt-head" ref={head} />
					</div>
					<p className="tt-muted">
						Red regions are cut. Click one to keep it. The line is
						the silence threshold.
					</p>
				</div>
				<div className="tt-card tt-controls">
					<label>
						Silence threshold: {settings.thresholdDb} dB
						<input
							type="range"
							min={-70}
							max={-10}
							value={settings.thresholdDb}
							onChange={(e) =>
								change({ thresholdDb: Number(e.target.value) })
							}
						/>
					</label>
					<label>
						Minimum silence:{" "}
						{Math.round(settings.minSilence * 1000)} ms
						<input
							type="range"
							min={100}
							max={2000}
							step={50}
							value={settings.minSilence * 1000}
							onChange={(e) =>
								change({
									minSilence: Number(e.target.value) / 1000,
								})
							}
						/>
					</label>
					<label>
						Keep around speech:{" "}
						{Math.round(settings.padding * 1000)} ms
						<input
							type="range"
							min={0}
							max={300}
							step={10}
							value={settings.padding * 1000}
							onChange={(e) =>
								change({
									padding: Number(e.target.value) / 1000,
								})
							}
						/>
					</label>
				</div>
				{cuts.length > 0 && (
					<ul className="tt-cuts tt-card">
						{cuts.map((cut) => (
							<li key={cut.id}>
								<input
									type="checkbox"
									checked={!restored.has(cut.id)}
									onChange={() => toggle(cut.id)}
									aria-label={`Cut ${clock(cut.start)}`}
								/>
								<button
									onClick={() =>
										video.current &&
										(video.current.currentTime = Math.max(
											0,
											cut.start - 1.5,
										))
									}
								>
									{clock(cut.start)}
								</button>
								<span className="tt-muted">
									{(cut.end - cut.start).toFixed(1)} s
								</span>
							</li>
						))}
					</ul>
				)}
				<div className="tt-actions">
					{phase === "exporting" ? (
						<>
							<progress value={progress} />
							<button
								onClick={() => {
									worker.current?.terminate();
									setPhase("review");
								}}
							>
								Cancel
							</button>
						</>
					) : (
						<button
							className="primary"
							onClick={exportFile}
							disabled={!cuts.length || !ranges.length}
						>
							Export tightened{" "}
							{analysis!.hasVideo ? "video" : "audio"}
						</button>
					)}
					<label className="tt-muted">
						<input
							type="checkbox"
							checked={skipCuts}
							onChange={(e) => setSkipCuts(e.target.checked)}
						/>{" "}
						Preview with cuts applied
					</label>
					<button
						onClick={() => {
							setPhase("idle");
							setFile(undefined);
						}}
					>
						New file
					</button>
				</div>
				{error && (
					<p className="tt-error" role="alert">
						{error}
					</p>
				)}
				{result && (
					<div className="tt-card tt-actions">
						<a
							className="tt-link"
							href={result.url}
							download={result.name}
						>
							Download {result.name}
						</a>
						<button
							onClick={() =>
								navigator.clipboard
									.writeText(summary)
									.then(() => setCopied(true))
							}
						>
							{copied ? "Copied" : "Copy summary"}
						</button>
						{result.note && (
							<span className="tt-muted">{result.note}</span>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
