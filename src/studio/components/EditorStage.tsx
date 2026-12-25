"use client";

import type {
	MouseEvent,
	RefObject,
	SyntheticEvent,
} from "react";
import { ASPECTS } from "../constants/editor";
import { CARD_CLASS, GLASS_CLASS, focus } from "../constants/styles";
import { clock } from "../lib/format";
import type { Aspect, Exported } from "../types";
import { IconButton, Range } from "./ui";

interface EditorStageProps {
	videoRef: RefObject<HTMLVideoElement | null>;
	canvasRef: RefObject<HTMLCanvasElement | null>;
	url?: string;
	width: number;
	canvasHeight: number;
	view: number;
	aspect: Aspect;
	time: number;
	duration: number;
	playing: boolean;
	muted: boolean;
	hasActiveZoom: boolean;
	message?: string;
	result?: Exported;
	onLoadedMetadata: (event: SyntheticEvent<HTMLVideoElement>) => void;
	onPlay: () => void;
	onPause: () => void;
	onCanvasClick: (event: MouseEvent<HTMLCanvasElement>) => void;
	onAspectChange: (aspect: Aspect) => void;
	onSeek: (time: number) => void;
	onTogglePlay: () => void;
	onZoomIn: () => void;
	onZoomOut: () => void;
	onFit: () => void;
}

export function EditorStage({
	videoRef,
	canvasRef,
	url,
	width,
	canvasHeight,
	view,
	aspect,
	time,
	duration,
	playing,
	muted,
	hasActiveZoom,
	message,
	result,
	onLoadedMetadata,
	onPlay,
	onPause,
	onCanvasClick,
	onAspectChange,
	onSeek,
	onTogglePlay,
	onZoomIn,
	onZoomOut,
	onFit,
}: EditorStageProps) {
	return (
		<main
			className={`relative min-w-0 flex-1 overflow-hidden bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:18px_18px] ${CARD_CLASS}`}
		>
			<video
				ref={videoRef}
				src={url}
				playsInline
				hidden
				preload="auto"
				muted={muted}
				onLoadedData={(e) => {
					if (e.currentTarget.currentTime === 0)
						e.currentTarget.currentTime = 0.01;
				}}
				onPlay={onPlay}
				onPause={onPause}
				onLoadedMetadata={onLoadedMetadata}
			/>
			<div className="absolute inset-x-5 bottom-16 top-5 flex items-center justify-center overflow-hidden">
				<canvas
					ref={canvasRef}
					width={width}
					height={canvasHeight}
					onClick={onCanvasClick}
					aria-label="Preview. With a zoom selected, click to choose where it zooms."
					style={{ transform: `scale(${view})` }}
					className={`max-h-full min-h-0 min-w-0 max-w-full rounded-xl bg-black transition-transform ${hasActiveZoom ? "cursor-crosshair" : ""}`}
				/>
			</div>

			<div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
				<select
					aria-label="Aspect ratio"
					value={aspect}
					onChange={(e) => onAspectChange(e.target.value as Aspect)}
					className={`${GLASS_CLASS} h-9 ${focus}`}
				>
					{ASPECTS.map((a) => (
						<option key={a}>{a}</option>
					))}
				</select>
				<div className={`${GLASS_CLASS} min-w-0 max-w-[480px] flex-1`}>
					<IconButton
						icon="back"
						label="Back 5 seconds"
						onClick={() => onSeek(time - 5)}
						disabled={!duration}
					/>
					<IconButton
						icon={playing ? "pause" : "play"}
						label={playing ? "Pause" : "Play"}
						onClick={onTogglePlay}
						disabled={!duration}
					/>
					<IconButton
						icon="forward"
						label="Forward 5 seconds"
						onClick={() => onSeek(time + 5)}
						disabled={!duration}
					/>
					<Range
						label="Seek"
						value={time}
						min={0}
						max={duration}
						step={0.01}
						onChange={onSeek}
						className="mx-2 min-w-0 flex-1"
					/>
					<span className="whitespace-nowrap pr-2 font-mono text-xs tabular-nums">
						{clock(time)}{" "}
						<span className="text-white/40">/ {clock(duration)}</span>
					</span>
				</div>
				<div className={GLASS_CLASS}>
					<IconButton
						icon="zoomIn"
						label="Zoom in canvas"
						onClick={onZoomIn}
					/>
					<IconButton
						icon="zoomOut"
						label="Zoom out canvas"
						onClick={onZoomOut}
					/>
					<IconButton icon="fit" label="Fit to screen" onClick={onFit} />
				</div>
			</div>

			{(message || result) && (
				<div className="absolute right-3 top-3 z-10 flex max-w-[320px] flex-col gap-2 rounded-xl border border-white/10 bg-[#1C1C22] p-3 shadow-2xl">
					{message && (
						<p role="alert" className="text-red-400">
							{message}
						</p>
					)}
					{result && (
						<>
							<video
								src={result.url}
								controls
								className="max-h-32 rounded-lg"
							/>
							<a
								href={result.url}
								download={result.name}
								className={`break-all font-semibold text-violet-300 hover:underline ${focus}`}
							>
								Download {result.name}
							</a>
							{result.note && (
								<span className="text-xs text-white/50">{result.note}</span>
							)}
						</>
					)}
				</div>
			)}
		</main>
	);
}
