"use client";

import { useEffect, useRef, useState } from "react";
import "../tighten/tighten.css";
import "../clips/clips.css";
import "./captions.css";
import { saveBlob } from "../files/zip";
import { shiftCues } from "../shared/retime";
import {
	formatTimestamp,
	parseSubtitles,
	parseTimestamp,
	serialize,
	type Cue,
	type SubtitleFormat,
} from "../shared/subtitles";
import { activeCue, mergeCue, splitCue } from "./model";
import { plain, presets } from "./style";

const sizes = { Small: 0.8, Medium: 1, Large: 1.3 };

function TimeInput({
	value,
	label,
	onCommit,
}: {
	value: number;
	label: string;
	onCommit: (ms: number) => void;
}) {
	const [draft, setDraft] = useState<string>();
	const commit = () => {
		const ms = draft === undefined ? undefined : parseTimestamp(draft);
		if (ms !== undefined) onCommit(ms);
		setDraft(undefined);
	};
	return (
		<input
			type="text"
			aria-label={label}
			value={draft ?? formatTimestamp(value, "vtt")}
			onChange={(e) => setDraft(e.target.value)}
			onBlur={commit}
			onKeyDown={(e) => e.key === "Enter" && commit()}
		/>
	);
}

export function CaptionStudio() {
	const [cues, setCues] = useState<Cue[]>([]);
	const [format, setFormat] = useState<SubtitleFormat>("srt");
	const [name, setName] = useState("captions");
	const [video, setVideo] = useState<File>();
	const [videoUrl, setVideoUrl] = useState<string>();
	const [active, setActive] = useState(-1);
	const [message, setMessage] = useState<string>();
	const [presetId, setPresetId] = useState("classic");
	const [size, setSize] = useState<keyof typeof sizes>("Medium");
	const [shift, setShift] = useState(0);
	const [burn, setBurn] = useState<{
		progress: number;
		running: boolean;
		url?: string;
		name?: string;
		note?: string;
	}>({ progress: 0, running: false });
	const [stageHeight, setStageHeight] = useState(300);
	const player = useRef<HTMLVideoElement>(null);
	const worker = useRef<Worker>(null);
	const preset = presets.find((item) => item.id === presetId)!;
	const style = { ...preset, size: preset.size * sizes[size] };

	useEffect(() => {
		if (!video) return;
		const url = URL.createObjectURL(video);
		setVideoUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [video]);

	useEffect(() => () => worker.current?.terminate(), []);

	useEffect(() => {
		let frame = 0;
		const tick = () => {
			const element = player.current;
			if (element) {
				const index = activeCue(cues, element.currentTime * 1000);
				setActive((current) => (current === index ? current : index));
				setStageHeight((current) =>
					current === element.clientHeight
						? current
						: element.clientHeight,
				);
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [cues]);

	const playhead = () =>
		Math.round((player.current?.currentTime ?? 0) * 1000);
	const edit = (index: number, patch: Partial<Cue>) =>
		setCues((all) =>
			all.map((cue, i) => (i === index ? { ...cue, ...patch } : cue)),
		);
	const attempt = (action: () => void) => {
		try {
			setMessage(undefined);
			action();
		} catch (error) {
			setMessage(error instanceof Error ? error.message : String(error));
		}
	};
	const invalid = cues.findIndex((cue) => cue.end <= cue.start);

	async function load(file?: File) {
		if (!file) return;
		attempt(() => undefined);
		try {
			const parsed = parseSubtitles(
				new TextDecoder("utf-8", { fatal: true }).decode(
					await file.arrayBuffer(),
				),
			);
			setCues(parsed.cues);
			setFormat(parsed.format);
			setName(file.name.replace(/\.[^.]+$/, ""));
		} catch (error) {
			setMessage(
				error instanceof Error && error.name !== "TypeError"
					? error.message
					: `${file.name} is not valid UTF-8 caption text`,
			);
		}
	}

	function save(target: SubtitleFormat) {
		saveBlob(
			new Blob([serialize({ format, cues }, target)], {
				type: target === "vtt" ? "text/vtt" : "application/x-subrip",
			}),
			`${name}.${target}`,
		);
	}

	function burnIn() {
		if (!video) return;
		worker.current?.terminate();
		setBurn({ progress: 0, running: true });
		const next = new Worker(new URL("./burn.worker.ts", import.meta.url), {
			type: "module",
		});
		next.onmessage = ({ data }) => {
			if (data.type === "progress")
				setBurn((current) => ({ ...current, progress: data.value }));
			else if (data.type === "done") {
				next.terminate();
				setBurn({
					progress: 1,
					running: false,
					url: URL.createObjectURL(data.blob),
					name: `${video.name.replace(/\.[^.]+$/, "")}-captioned.${data.container}`,
					note: data.note,
				});
			} else {
				next.terminate();
				setBurn({ progress: 0, running: false });
				setMessage(data.message);
			}
		};
		next.onerror = () => {
			next.terminate();
			setBurn({ progress: 0, running: false });
			setMessage(
				"The processing worker crashed. The video may be too large for this browser.",
			);
		};
		next.postMessage({
			file: video,
			cues: cues.map(({ start, end, text }) => ({ start, end, text })),
			style,
		});
		worker.current = next;
	}

	const shown = active >= 0 ? cues[active] : undefined;
	const overlayFont = style.size * stageHeight;

	return (
		<div className="tt">
			<div className="tt-actions">
				<label className="tt-link">
					Open SRT or VTT
					<input
						type="file"
						accept=".srt,.vtt"
						hidden
						onChange={(e) => void load(e.target.files?.[0])}
					/>
				</label>
				<label
					className="tt-link"
					style={{
						background: "var(--panel)",
						color: "var(--text)",
						border: "1px solid var(--line)",
					}}
				>
					{video ? "Change video" : "Add video (optional)"}
					<input
						type="file"
						accept="video/*,.mkv"
						hidden
						onChange={(e) => setVideo(e.target.files?.[0])}
					/>
				</label>
			</div>
			{message && (
				<p className="tt-error" role="alert">
					{message}
				</p>
			)}
			{videoUrl && (
				<div className="tt-card cs-stage">
					<video ref={player} src={videoUrl} controls playsInline />
					{shown && (
						<div
							className="cs-overlay"
							style={{
								fontSize: overlayFont,
								fontWeight: style.weight,
								color: style.color,
								...(style.position === "bottom"
									? { bottom: `${(1 - 0.92) * 100 + 4}%` }
									: {
											top: "50%",
											transform: "translateY(-50%)",
										}),
								...(style.stroke
									? {
											WebkitTextStroke: `${overlayFont * 0.16}px ${style.stroke}`,
											paintOrder: "stroke fill",
										}
									: {}),
								...(style.box ? { textShadow: "none" } : {}),
							}}
						>
							<span
								style={
									style.box
										? {
												background: style.box,
												padding: `0 ${overlayFont * 0.4}px`,
												boxDecorationBreak: "clone",
												WebkitBoxDecorationBreak:
													"clone",
											}
										: undefined
								}
							>
								{plain(shown.text)}
							</span>
						</div>
					)}
				</div>
			)}
			{cues.length === 0 ? (
				<p className="tt-muted">
					Open an SRT or VTT file to start editing. Add the video to
					preview and burn in captions.
				</p>
			) : (
				<>
					<div className="tt-actions">
						<button
							onClick={() =>
								attempt(() =>
									setCues((all) =>
										[
											...all,
											{
												start: playhead(),
												end: playhead() + 2000,
												text: "New caption",
											},
										].sort((a, b) => a.start - b.start),
									),
								)
							}
						>
							Add caption at playhead
						</button>
						<input
							type="number"
							aria-label="Shift all by milliseconds"
							step={100}
							value={shift}
							onChange={(e) => setShift(Number(e.target.value))}
							style={{ width: 110 }}
						/>
						<button
							onClick={() =>
								attempt(() =>
									setCues((all) => shiftCues(all, shift)),
								)
							}
						>
							Shift all (ms)
						</button>
						<span className="tt-muted">{cues.length} captions</span>
					</div>
					<div className="tt-card cs-list">
						{cues.map((cue, index) => (
							<div
								className={
									index === active ? "cs-row on" : "cs-row"
								}
								key={index}
							>
								<button
									aria-label={`Go to caption ${index + 1}`}
									onClick={() =>
										player.current &&
										(player.current.currentTime =
											cue.start / 1000)
									}
								>
									{index + 1}
								</button>
								<TimeInput
									value={cue.start}
									label={`Start ${index + 1}`}
									onCommit={(ms) =>
										edit(index, { start: ms })
									}
								/>
								<TimeInput
									value={cue.end}
									label={`End ${index + 1}`}
									onCommit={(ms) => edit(index, { end: ms })}
								/>
								<textarea
									aria-label={`Text ${index + 1}`}
									value={cue.text}
									onChange={(e) =>
										edit(index, { text: e.target.value })
									}
								/>
								<div className="cl-fields">
									<button
										disabled={!video}
										onClick={() =>
											attempt(() =>
												setCues((all) =>
													splitCue(
														all,
														index,
														playhead(),
													),
												),
											)
										}
									>
										Split at playhead
									</button>
									<button
										onClick={() =>
											attempt(() =>
												setCues((all) =>
													mergeCue(all, index),
												),
											)
										}
									>
										Merge with next
									</button>
									<button
										onClick={() =>
											setCues((all) =>
												all.filter(
													(_, i) => i !== index,
												),
											)
										}
									>
										Delete
									</button>
									{cue.end <= cue.start && (
										<span className="tt-error">
											End must be after start
										</span>
									)}
								</div>
							</div>
						))}
					</div>
					<div className="tt-card tt-actions">
						<button
							className="primary"
							disabled={invalid >= 0}
							onClick={() => save("srt")}
						>
							Download SRT
						</button>
						<button
							className="primary"
							disabled={invalid >= 0}
							onClick={() => save("vtt")}
						>
							Download VTT
						</button>
						{invalid >= 0 && (
							<span className="tt-error">
								Fix caption {invalid + 1} before exporting.
							</span>
						)}
					</div>
					{video && (
						<div className="tt-card tt-actions">
							<label className="tt-muted">
								Style{" "}
								<select
									value={presetId}
									onChange={(e) =>
										setPresetId(e.target.value)
									}
								>
									{presets.map((item) => (
										<option key={item.id} value={item.id}>
											{item.label}
										</option>
									))}
								</select>
							</label>
							<label className="tt-muted">
								Size{" "}
								<select
									value={size}
									onChange={(e) =>
										setSize(
											e.target
												.value as keyof typeof sizes,
										)
									}
								>
									{Object.keys(sizes).map((key) => (
										<option key={key}>{key}</option>
									))}
								</select>
							</label>
							{burn.running ? (
								<>
									<progress value={burn.progress} />
									<button
										onClick={() => {
											worker.current?.terminate();
											setBurn({
												progress: 0,
												running: false,
											});
										}}
									>
										Cancel
									</button>
								</>
							) : (
								<button
									className="primary"
									disabled={invalid >= 0}
									onClick={burnIn}
								>
									Export video with burned-in captions
								</button>
							)}
							{burn.url && (
								<a
									className="tt-link"
									href={burn.url}
									download={burn.name}
								>
									Download {burn.name}
								</a>
							)}
							{burn.note && (
								<span className="tt-muted">{burn.note}</span>
							)}
						</div>
					)}
				</>
			)}
		</div>
	);
}
