"use client";

import type { MouseEvent, SyntheticEvent } from "react";
import { useEffect, useRef, useState } from "react";
import {
	DEFAULT_ASPECT,
	DEFAULT_HEIGHT,
	DEFAULT_LOOK,
	DEFAULT_PPS,
	DEFAULT_RATE,
	DEFAULT_TRACKS,
	DEFAULT_VIEW,
} from "../constants/editor";
import { SHELL_CLASS } from "../constants/styles";
import { useObjectUrl } from "../hooks/useObjectUrl";
import { usePlaybackLoop } from "../hooks/usePlaybackLoop";
import { useScreenRecorder } from "../hooks/useScreenRecorder";
import { useSpacebarShortcut } from "../hooks/useSpacebarShortcut";
import { useVideoExport } from "../hooks/useVideoExport";
import { round } from "../lib/format";
import { layout, outputSize } from "../lib/scene";
import type { Aspect, Look, Tracks, TrimRange, Zoom } from "../types";
import { EditorEmptyState } from "./EditorEmptyState";
import { EditorHeader } from "./EditorHeader";
import { EditorSidebar } from "./EditorSidebar";
import { EditorStage } from "./EditorStage";
import { EditorTimelinePanel } from "./EditorTimelinePanel";

export function Editor() {
	const [file, setFile] = useState<File>();
	const { url, setSource, clearSource } = useObjectUrl();
	const [duration, setDuration] = useState(0);
	const [look, setLook] = useState<Look>(DEFAULT_LOOK);
	const [aspect, setAspect] = useState<Aspect>(DEFAULT_ASPECT);
	const [height, setHeight] = useState<1080 | 720>(DEFAULT_HEIGHT);
	const [zooms, setZooms] = useState<Zoom[]>([]);
	const [selected, setSelected] = useState<number>();
	const [trim, setTrim] = useState<TrimRange>({ start: 0, end: 0 });
	const [time, setTime] = useState(0);
	const [pps, setPps] = useState(DEFAULT_PPS);
	const [playing, setPlaying] = useState(false);
	const [message, setMessage] = useState<string>();
	const [name, setName] = useState("");
	const [rate, setRate] = useState(DEFAULT_RATE);
	const [view, setView] = useState(DEFAULT_VIEW);
	const [tracks, setTracks] = useState<Tracks>(DEFAULT_TRACKS);
	const video = useRef<HTMLVideoElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const nextId = useRef(1);
	const [width, canvasHeight] = outputSize(aspect, 720);

	const {
		exporting,
		progress,
		result,
		setResult,
		exportVideo,
		cancelExport,
	} = useVideoExport({
		file,
		name,
		aspect,
		height,
		look,
		zooms,
		trim,
		tracks,
		setMessage,
	});
	const { recording, record, stopRecording } = useScreenRecorder({
		onRecorded: open,
		setMessage,
	});
	useEffect(() => {
		if (video.current) video.current.playbackRate = rate;
	}, [rate, url, duration]);
	usePlaybackLoop({
		video,
		canvas,
		duration,
		look,
		zooms,
		trim,
		aspect,
		tracks,
		setTime,
	});
	useSpacebarShortcut(toggle);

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

	function open(picked?: File) {
		if (!picked) return;
		setSource(picked);
		setFile(picked);
		setName(picked.name);
		setView(1);
		setZooms([]);
		setSelected(undefined);
		setResult(undefined);
		setMessage(undefined);
		setDuration(0);
	}

	function reset() {
		clearSource();
		setFile(undefined);
		setResult(undefined);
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

	function pickFocus(event: MouseEvent<HTMLCanvasElement>) {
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

	const seek = (t: number) => {
		if (video.current)
			video.current.currentTime = Math.min(duration, Math.max(0, t));
	};
	const patchLook = (patch: Partial<Look>) => setLook({ ...look, ...patch });
	const deleteZoom = (id: number) => {
		setZooms((all) => all.filter((zoom) => zoom.id !== id));
		setSelected(undefined);
	};
	const changeRate = () =>
		setRate((r) => (r === 2 ? 0.5 : r === 0.5 ? 1 : r + 0.5));
	const toggleTrack = (key: keyof Tracks) =>
		setTracks((t) => ({ ...t, [key]: !t[key] }));

	function handleLoadedMetadata(event: SyntheticEvent<HTMLVideoElement>) {
		const d = event.currentTarget.duration;
		setDuration(d);
		setTrim({ start: 0, end: round(d) });
		setPps(Math.min(120, Math.max(10, (window.innerWidth - 270) / d)));
	}

	if (!file)
		return (
			<EditorEmptyState
				recording={recording}
				message={message}
				onOpen={open}
				onToggleRecording={() =>
					void (recording ? stopRecording.current?.() : record())
				}
			/>
		);

	const active = zooms.find((zoom) => zoom.id === selected);
	const canExport = !(trim.end <= trim.start);

	return (
		<div
			className={`flex h-screen flex-col gap-3 overflow-hidden p-3 ${SHELL_CLASS}`}
		>
			<EditorHeader
				name={name}
				height={height}
				exporting={exporting}
				progress={progress}
				canExport={canExport}
				onNameChange={(value) => setName(value)}
				onNameBlur={() => !name.trim() && setName(file.name)}
				onHeightChange={setHeight}
				onNew={reset}
				onCancelExport={cancelExport}
				onExport={exportVideo}
			/>

			<div className="flex min-h-0 flex-1 gap-3">
				<EditorStage
					videoRef={video}
					canvasRef={canvas}
					url={url}
					width={width}
					canvasHeight={canvasHeight}
					view={view}
					aspect={aspect}
					time={time}
					duration={duration}
					playing={playing}
					muted={tracks.muted}
					hasActiveZoom={Boolean(active)}
					message={message}
					result={result}
					onLoadedMetadata={handleLoadedMetadata}
					onPlay={() => setPlaying(true)}
					onPause={() => setPlaying(false)}
					onCanvasClick={pickFocus}
					onAspectChange={setAspect}
					onSeek={seek}
					onTogglePlay={toggle}
					onZoomIn={() => setView((v) => Math.min(2, v + 0.25))}
					onZoomOut={() => setView((v) => Math.max(0.5, v - 0.25))}
					onFit={() => setView(1)}
				/>

				<EditorSidebar
					look={look}
					aspect={aspect}
					height={height}
					activeZoom={active}
					duration={duration}
					zoomLocked={tracks.zoomLocked}
					onLookChange={patchLook}
					onAspectChange={setAspect}
					onAddZoom={() => addZoom()}
					onZoomChange={patchZoom}
					onDeleteZoom={deleteZoom}
				/>
			</div>

			<EditorTimelinePanel
				duration={duration}
				time={time}
				trim={trim}
				zooms={zooms}
				selected={selected}
				pps={pps}
				name={name}
				url={url}
				tracks={tracks}
				rate={rate}
				onToggle={toggleTrack}
				onSeek={seek}
				onTrim={setTrim}
				onZoom={patchZoom}
				onSelect={setSelected}
				onAdd={addZoom}
				onRateChange={changeRate}
				onPpsChange={(value) => setPps(value)}
			/>
		</div>
	);
}
