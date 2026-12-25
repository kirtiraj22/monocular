"use client";

import { CARD_CLASS, focus } from "../constants/styles";
import type { Tracks, TrimRange, Zoom } from "../types";
import { Timeline } from "./Timeline";
import { Range } from "./ui";

interface EditorTimelinePanelProps {
	duration: number;
	time: number;
	trim: TrimRange;
	zooms: Zoom[];
	selected?: number;
	pps: number;
	name: string;
	url?: string;
	tracks: Tracks;
	rate: number;
	onToggle: (key: keyof Tracks) => void;
	onSeek: (time: number) => void;
	onTrim: (trim: TrimRange) => void;
	onZoom: (id: number, patch: Partial<Zoom>) => void;
	onSelect: (id?: number) => void;
	onAdd: (at: number) => void;
	onRateChange: () => void;
	onPpsChange: (value: number) => void;
}

export function EditorTimelinePanel({
	duration,
	time,
	trim,
	zooms,
	selected,
	pps,
	name,
	url,
	tracks,
	rate,
	onToggle,
	onSeek,
	onTrim,
	onZoom,
	onSelect,
	onAdd,
	onRateChange,
	onPpsChange,
}: EditorTimelinePanelProps) {
	return (
		<section
			className={`flex h-[190px] shrink-0 flex-col overflow-hidden ${CARD_CLASS}`}
		>
			{duration > 0 && (
				<Timeline
					duration={duration}
					time={time}
					trim={trim}
					zooms={zooms}
					selected={selected}
					pps={pps}
					name={name}
					url={url}
					tracks={tracks}
					onToggle={onToggle}
					onSeek={onSeek}
					onTrim={onTrim}
					onZoom={onZoom}
					onSelect={onSelect}
					onAdd={onAdd}
					corner={
						<>
							<button
								type="button"
								title="Preview playback speed"
								onClick={onRateChange}
								className={`whitespace-nowrap rounded-full bg-white/[0.07] px-2 py-1 hover:bg-white/15 ${focus}`}
							>
								Speed{" "}
								<b className="tabular-nums text-white">
									{rate.toFixed(1)}X
								</b>
							</button>
							<Range
								label="Timeline zoom"
								value={pps}
								min={10}
								max={200}
								step={1}
								onChange={onPpsChange}
								className="w-16"
							/>
						</>
					}
				/>
			)}
		</section>
	);
}
