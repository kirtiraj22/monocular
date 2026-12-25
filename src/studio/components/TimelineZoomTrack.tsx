"use client";

import {
	TRIM_HANDLE_CLASS,
} from "../constants/timeline";
import { focus } from "../constants/styles";
import { clamp } from "../lib/format";
import { drag } from "../lib/timeline";
import type { Tracks, Zoom } from "../types";
import { Icon, IconButton } from "./ui";
import { TimelineRow } from "./TimelineRow";

interface TimelineZoomTrackProps {
	duration: number;
	time: number;
	zooms: Zoom[];
	selected?: number;
	pps: number;
	tracks: Tracks;
	onToggle: (key: keyof Tracks) => void;
	onZoom: (id: number, patch: Partial<Zoom>) => void;
	onSelect: (id?: number) => void;
	onAdd: (at: number) => void;
}

export function TimelineZoomTrack({
	duration,
	time,
	zooms,
	selected,
	pps,
	tracks,
	onToggle,
	onZoom,
	onSelect,
	onAdd,
}: TimelineZoomTrackProps) {
	const lastEnd = Math.max(0, ...zooms.map((z) => z.end));

	return (
		<TimelineRow
			label="ZOOM"
			className="h-14"
			controls={
				<>
					<IconButton
						icon={tracks.zoomLocked ? "lock" : "unlock"}
						label="Lock zoom track"
						aria-pressed={tracks.zoomLocked}
						onClick={() => onToggle("zoomLocked")}
					/>
					<IconButton
						icon={tracks.zoomHidden ? "eyeOff" : "eye"}
						label="Disable zooms (preview and export)"
						aria-pressed={tracks.zoomHidden}
						onClick={() => onToggle("zoomHidden")}
					/>
				</>
			}
		>
			<div
				className={`absolute inset-y-1.5 left-0 rounded-lg bg-white/[0.03] ${tracks.zoomHidden ? "opacity-40" : ""}`}
				style={{ width: duration * pps }}
				onDoubleClick={(e) => {
					if (e.target === e.currentTarget)
						onAdd(
							(e.clientX -
								e.currentTarget.getBoundingClientRect().left) /
								pps,
						);
				}}
			>
				{zooms.map((zoom, index) => (
					<div
						key={zoom.id}
						aria-current={zoom.id === selected}
						style={{
							left: zoom.start * pps,
							width: Math.max(12, (zoom.end - zoom.start) * pps),
						}}
						className="absolute inset-y-0 flex cursor-grab touch-none items-center overflow-hidden whitespace-nowrap rounded-lg bg-cyan-500/80 px-3 text-xs font-semibold shadow-[0_0_14px_rgba(6,182,212,0.3)] transition-colors hover:bg-cyan-500 aria-[current=true]:ring-2 aria-[current=true]:ring-inset aria-[current=true]:ring-white"
						onPointerDown={(e) => {
							onSelect(zoom.id);
							if (tracks.zoomLocked) return;
							const length = zoom.end - zoom.start;
							const s = zoom.start;
							drag(e, (dx) => {
								const start = clamp(
									s + dx / pps,
									0,
									duration - length,
								);
								onZoom(zoom.id, {
									start,
									end: start + length,
								});
							});
						}}
					>
						Zoom {index + 1} · {zoom.scale.toFixed(1)}x
						{!tracks.zoomLocked && (
							<i
								className={`${TRIM_HANDLE_CLASS} right-0`}
								aria-label="Resize zoom"
								onPointerDown={(e) => {
									const s = zoom.end;
									drag(e, (dx) =>
										onZoom(zoom.id, {
											end: clamp(
												s + dx / pps,
												zoom.start + 0.5,
												duration,
											),
										}),
									);
								}}
							/>
						)}
					</div>
				))}
				<button
					type="button"
					disabled={tracks.zoomLocked}
					onClick={() => onAdd(time)}
					style={{ left: lastEnd * pps + 8 }}
					className={`absolute inset-y-0 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-teal-600/50 px-3 text-xs font-medium hover:bg-teal-600 disabled:opacity-30 ${focus}`}
				>
					<Icon name="plus" className="size-3.5" /> Add zoom
				</button>
			</div>
		</TimelineRow>
	);
}
