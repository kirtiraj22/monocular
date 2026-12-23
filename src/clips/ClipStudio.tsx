"use client";

import { useEffect, useRef, useState } from "react";
import "../tighten/tighten.css";
import "./clips.css";
import { createZip, saveBlob } from "../files/zip";
import { toolkit } from "../app/components/toolkit";

interface Clip {
	id: number;
	name: string;
	start: number;
	end: number;
}

interface Render {
	status: "running" | "done" | "failed";
	progress: number;
	blob?: Blob;
	error?: string;
}

const stamp = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
const fileName = (clip: Clip, format: string) =>
	`${clip.name.trim().replace(/[^\w.-]+/g, "-") || "clip"}.${format}`;

export function ClipStudio() {
	const [file, setFile] = useState<File>();
	const [url, setUrl] = useState<string>();
	const [duration, setDuration] = useState(0);
	const [clips, setClips] = useState<Clip[]>([]);
	const [format, setFormat] = useState("mp4");
	const [renders, setRenders] = useState<Record<number, Render>>({});
	const [running, setRunning] = useState(false);
	const [stopAt, setStopAt] = useState<number>();
	const video = useRef<HTMLVideoElement>(null);
	const controller = useRef<AbortController>(null);
	const next = useRef(1);

	useEffect(() => {
		if (!file) return;
		const source = URL.createObjectURL(file);
		setUrl(source);
		return () => URL.revokeObjectURL(source);
	}, [file]);

	useEffect(() => {
		if (stopAt === undefined) return;
		let frame = 0;
		const tick = () => {
			const player = video.current;
			if (player && (player.currentTime >= stopAt || player.paused)) {
				player.pause();
				setStopAt(undefined);
			} else frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [stopAt]);

	const now = () => Math.round((video.current?.currentTime ?? 0) * 10) / 10;
	const update = (id: number, patch: Partial<Clip>) =>
		setClips((all) =>
			all.map((clip) => (clip.id === id ? { ...clip, ...patch } : clip)),
		);
	const problem = (clip: Clip) =>
		clip.end <= clip.start
			? "End must be after start"
			: clip.end > duration + 0.05
				? "End is past the video"
				: clip.start < 0
					? "Start is before zero"
					: undefined;

	function add() {
		const start = now();
		const id = next.current++;
		setClips((all) => [
			...all,
			{
				id,
				name: `clip-${id}`,
				start,
				end: Math.min(duration, Math.round((start + 15) * 10) / 10),
			},
		]);
	}

	function preview(clip: Clip) {
		const player = video.current;
		if (!player) return;
		player.currentTime = clip.start;
		void player.play();
		setStopAt(clip.end);
	}

	async function render(clip: Clip, signal?: AbortSignal) {
		setRenders((all) => ({
			...all,
			[clip.id]: { status: "running", progress: 0 },
		}));
		try {
			const result = await toolkit.execute(
				toolkit.registry.get("video-trim"),
				[file!],
				{ start: clip.start, end: clip.end, format },
				{
					signal,
					onProgress: (progress) =>
						setRenders((all) => ({
							...all,
							[clip.id]: { status: "running", progress },
						})),
				},
			);
			setRenders((all) => ({
				...all,
				[clip.id]: {
					status: "done",
					progress: 1,
					blob: result.files[0]!.blob,
				},
			}));
		} catch (error) {
			setRenders((all) => ({
				...all,
				[clip.id]: {
					status: "failed",
					progress: 0,
					error:
						error instanceof Error ? error.message : String(error),
				},
			}));
		}
	}

	async function renderAll() {
		controller.current = new AbortController();
		setRunning(true);
		for (const clip of clips)
			if (!problem(clip) && !controller.current.signal.aborted)
				await render(clip, controller.current.signal);
		setRunning(false);
	}

	async function zip() {
		const done = clips.filter((clip) => renders[clip.id]?.blob);
		saveBlob(
			await createZip(
				done.map((clip) => ({
					name: fileName(clip, format),
					blob: renders[clip.id]!.blob!,
				})),
			),
			`${file!.name.replace(/\.[^.]+$/, "")}-clips.zip`,
		);
	}

	if (!file)
		return (
			<label
				className="tt-drop"
				onDragOver={(e) => e.preventDefault()}
				onDrop={(e) => {
					e.preventDefault();
					setFile(e.dataTransfer.files[0]);
				}}
			>
				<strong>Drop one video</strong>
				<span>
					MP4, MOV, WebM or MKV. Pick as many ranges as you like.
				</span>
				<input
					type="file"
					accept="video/*,.mkv"
					onChange={(e) => setFile(e.target.files?.[0])}
				/>
			</label>
		);

	const finished = clips.filter((clip) => renders[clip.id]?.blob).length;
	return (
		<div className="tt">
			<div className="tt-card">
				<video
					ref={video}
					src={url}
					controls
					playsInline
					style={{
						width: "100%",
						maxHeight: 380,
						background: "#000",
						borderRadius: 10,
					}}
					onLoadedMetadata={(e) =>
						setDuration(e.currentTarget.duration)
					}
				/>
			</div>
			<div className="tt-actions">
				<button className="primary" onClick={add}>
					Add clip starting at playhead
				</button>
				<label className="tt-muted">
					Format{" "}
					<select
						value={format}
						onChange={(e) => {
							setFormat(e.target.value);
							setRenders({});
						}}
					>
						<option>mp4</option>
						<option>webm</option>
					</select>
				</label>
				<button
					onClick={() => {
						setFile(undefined);
						setClips([]);
						setRenders({});
					}}
				>
					New video
				</button>
			</div>
			<div className="tt-card">
				{clips.length === 0 && (
					<p className="tt-muted">
						Play or scrub the video, then add a clip. Adjust each
						range with the playhead buttons.
					</p>
				)}
				{clips.map((clip) => {
					const state = renders[clip.id];
					const error = problem(clip);
					return (
						<div className="cl-row" key={clip.id}>
							<div className="cl-fields">
								<input
									type="text"
									aria-label="Clip name"
									value={clip.name}
									onChange={(e) =>
										update(clip.id, {
											name: e.target.value,
										})
									}
								/>
								<input
									type="number"
									step={0.1}
									aria-label="Start seconds"
									value={clip.start}
									onChange={(e) =>
										update(clip.id, {
											start: Number(e.target.value),
										})
									}
								/>
								<button
									onClick={() =>
										update(clip.id, { start: now() })
									}
								>
									Start = playhead
								</button>
								<input
									type="number"
									step={0.1}
									aria-label="End seconds"
									value={clip.end}
									onChange={(e) =>
										update(clip.id, {
											end: Number(e.target.value),
										})
									}
								/>
								<button
									onClick={() =>
										update(clip.id, { end: now() })
									}
								>
									End = playhead
								</button>
							</div>
							<div className="cl-fields">
								<span className="tt-muted">
									{stamp(clip.start)} to {stamp(clip.end)} (
									{Math.max(0, clip.end - clip.start).toFixed(
										1,
									)}{" "}
									s)
								</span>
								<button
									onClick={() => preview(clip)}
									disabled={Boolean(error)}
								>
									Preview
								</button>
								<button
									onClick={() => void render(clip)}
									disabled={
										Boolean(error) ||
										running ||
										state?.status === "running"
									}
								>
									Export
								</button>
								<button
									onClick={() => {
										setClips((all) =>
											all.filter(
												(item) => item.id !== clip.id,
											),
										);
										setRenders((all) =>
											Object.fromEntries(
												Object.entries(all).filter(
													([key]) =>
														Number(key) !== clip.id,
												),
											),
										);
									}}
								>
									Remove
								</button>
								{state?.status === "running" && (
									<progress value={state.progress} />
								)}
								{state?.blob && (
									<button
										onClick={() =>
											saveBlob(
												state.blob!,
												fileName(clip, format),
											)
										}
									>
										Download
									</button>
								)}
							</div>
							{(error || state?.error) && (
								<span className="tt-error" role="alert">
									{error ?? state?.error}
								</span>
							)}
						</div>
					);
				})}
			</div>
			{clips.length > 0 && (
				<div className="tt-actions">
					{running ? (
						<button onClick={() => controller.current?.abort()}>
							Cancel
						</button>
					) : (
						<button
							className="primary"
							onClick={() => void renderAll()}
							disabled={clips.some(problem)}
						>
							Export all clips
						</button>
					)}
					{finished > 0 && (
						<button onClick={() => void zip()}>
							Download {finished} as ZIP
						</button>
					)}
				</div>
			)}
			<p className="tt-muted">
				Each clip is re-encoded for frame-accurate cuts and stays in
				memory until you leave this page. Long clips take a while.
			</p>
		</div>
	);
}
