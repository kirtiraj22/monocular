"use client";

import { TRIM_HANDLE_CLASS } from "../constants/timeline";
import { clamp } from "../lib/format";
import { drag } from "../lib/timeline";
import type { Tracks, TrimRange } from "../types";
import { IconButton } from "./ui";
import { TimelineRow } from "./TimelineRow";

interface TimelineVideoTrackProps {
	duration: number;
	trim: TrimRange;
	pps: number;
	name: string;
	url?: string;
	tracks: Tracks;
	onToggle: (key: keyof Tracks) => void;
	onTrim: (trim: TrimRange) => void;
}

export function TimelineVideoTrack({
	duration,
	trim,
	pps,
	name,
	url,
	tracks,
	onToggle,
	onTrim,
}: TimelineVideoTrackProps) {
	return (
		<TimelineRow
			label="VIDEO 1"
			className="h-[72px]"
			controls={
				<>
					<IconButton
						icon={tracks.videoLocked ? "lock" : "unlock"}
						label="Lock video track"
						aria-pressed={tracks.videoLocked}
						onClick={() => onToggle("videoLocked")}
					/>
					<IconButton
						icon={tracks.videoHidden ? "eyeOff" : "eye"}
						label="Hide video in preview"
						aria-pressed={tracks.videoHidden}
						onClick={() => onToggle("videoHidden")}
					/>
					<IconButton
						icon={tracks.muted ? "muted" : "sound"}
						label="Mute preview"
						aria-pressed={tracks.muted}
						onClick={() => onToggle("muted")}
					/>
				</>
			}
		>
			<div
				className="absolute inset-y-1.5 flex items-center gap-2 overflow-hidden rounded-xl border border-violet-400/30 bg-violet-600/85 px-3"
				style={{
					left: trim.start * pps,
					width: (trim.end - trim.start) * pps,
				}}
			>
				{url &&
					[0.1, 0.6].map((at) => (
						<video
							key={at}
							src={`${url}#t=${(duration * at).toFixed(1)}`}
							muted
							preload="metadata"
							tabIndex={-1}
							className="pointer-events-none h-8 w-14 shrink-0 rounded-md bg-black/40 object-cover"
						/>
					))}
				<span className="max-w-[240px] shrink-0 truncate text-xs font-medium">
					{name}
				</span>
				<div
					aria-hidden
					className="h-5 flex-1 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.35)_0_2px,transparent_2px_5px)] [mask-image:repeating-linear-gradient(90deg,#000_0,transparent_23px,#000_37px)]"
				/>
				{!tracks.videoLocked && (
					<>
						<i
							className={`${TRIM_HANDLE_CLASS} left-0`}
							aria-label="Trim start"
							onPointerDown={(e) => {
								const s = trim.start;
								drag(e, (dx) =>
									onTrim({
										...trim,
										start: clamp(
											s + dx / pps,
											0,
											trim.end - 0.3,
										),
									}),
								);
							}}
						/>
						<i
							className={`${TRIM_HANDLE_CLASS} right-0`}
							aria-label="Trim end"
							onPointerDown={(e) => {
								const s = trim.end;
								drag(e, (dx) =>
									onTrim({
										...trim,
										end: clamp(
											s + dx / pps,
											trim.start + 0.3,
											duration,
										),
									}),
								);
							}}
						/>
					</>
				)}
			</div>
		</TimelineRow>
	);
}
