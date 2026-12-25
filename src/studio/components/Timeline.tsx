"use client";

import type { PointerEvent, ReactNode } from "react";
import {
	TIMELINE_GUTTER,
	TIMELINE_LABEL_WIDTH,
} from "../constants/timeline";
import { clamp, stamp } from "../lib/format";
import { drag, timelineStep } from "../lib/timeline";
import type { Tracks, TrimRange, Zoom } from "../types";
import { TimelineVideoTrack } from "./TimelineVideoTrack";
import { TimelineZoomTrack } from "./TimelineZoomTrack";

export interface TimelineProps {
	duration: number;
	time: number;
	trim: TrimRange;
	zooms: Zoom[];
	selected?: number;
	pps: number;
	name: string;
	url?: string;
	tracks: Tracks;
	onToggle: (key: keyof Tracks) => void;
	onSeek: (time: number) => void;
	onTrim: (trim: TrimRange) => void;
	onZoom: (id: number, patch: Partial<Zoom>) => void;
	onSelect: (id?: number) => void;
	onAdd: (at: number) => void;
	corner: ReactNode;
}

export function Timeline({
	duration,
	time,
	trim,
	zooms,
	selected,
	pps,
	name,
	url,
	tracks,
	onToggle,
	onSeek,
	onTrim,
	onZoom,
	onSelect,
	onAdd,
	corner,
}: TimelineProps) {
	const step = timelineStep(pps);
	const ticks = Array.from(
		{ length: Math.floor(duration / step) + 1 },
		(_, i) => i * step,
	);

	function scrub(event: PointerEvent<HTMLDivElement>) {
		const box = event.currentTarget.getBoundingClientRect();
		const x0 = event.clientX;
		const at = (x: number) =>
			onSeek(clamp((x - box.left) / pps, 0, duration));
		at(x0);
		drag(event, (dx) => at(x0 + dx));
	}

	return (
		<div className="min-h-0 flex-1 overflow-auto">
			<div
				className="relative min-w-full select-none"
				style={{
					width: TIMELINE_LABEL_WIDTH + TIMELINE_GUTTER + duration * pps + 130,
				}}
			>
				<div className="sticky top-0 z-30 flex h-9 bg-[#131317]">
					<div
						className="sticky left-0 z-30 flex shrink-0 items-center justify-between gap-2 bg-[#131317] px-2 text-[11px] text-white/60"
						style={{ width: TIMELINE_LABEL_WIDTH }}
					>
						{corner}
					</div>
					<div
						className="relative cursor-col-resize touch-none bg-[radial-gradient(circle,rgba(255,255,255,0.2)_1px,transparent_1.5px)] bg-[length:12px_100%]"
						style={{ marginLeft: TIMELINE_GUTTER, width: duration * pps }}
						onPointerDown={scrub}
					>
						{ticks.map((tick) => (
							<span
								key={tick}
								className="absolute top-2 bg-[#131317] pr-2 text-[11px] tabular-nums text-white/55"
								style={{ left: tick * pps }}
							>
								{stamp(tick)}
							</span>
						))}
						<span
							className="pointer-events-none absolute bottom-0 h-3 w-2.5 -translate-x-1/2 rounded-full bg-orange-500"
							style={{ left: time * pps }}
						/>
					</div>
				</div>

				<TimelineVideoTrack
					duration={duration}
					trim={trim}
					pps={pps}
					name={name}
					url={url}
					tracks={tracks}
					onToggle={onToggle}
					onTrim={onTrim}
				/>

				<TimelineZoomTrack
					duration={duration}
					time={time}
					zooms={zooms}
					selected={selected}
					pps={pps}
					tracks={tracks}
					onToggle={onToggle}
					onZoom={onZoom}
					onSelect={onSelect}
					onAdd={onAdd}
				/>

				<div
					className="pointer-events-none absolute bottom-0 top-8 z-20 w-0.5 -translate-x-1/2 bg-orange-500"
					style={{ left: TIMELINE_LABEL_WIDTH + TIMELINE_GUTTER + time * pps }}
				/>
			</div>
		</div>
	);
}
