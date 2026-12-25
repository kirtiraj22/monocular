"use client";

import type { PointerEvent, ReactNode } from "react";
import type { Zoom } from "./scene";
import { focus, Icon, IconButton } from "./ui";

export type Tracks = {
	videoLocked: boolean;
	videoHidden: boolean;
	muted: boolean;
	zoomLocked: boolean;
	zoomHidden: boolean;
};

interface Props {
	duration: number;
	time: number;
	trim: { start: number; end: number };
	zooms: Zoom[];
	selected?: number;
	pps: number;
	name: string;
	url?: string;
	tracks: Tracks;
	onToggle: (key: keyof Tracks) => void;
	onSeek: (time: number) => void;
	onTrim: (trim: { start: number; end: number }) => void;
	onZoom: (id: number, patch: Partial<Zoom>) => void;
	onSelect: (id?: number) => void;
	onAdd: (at: number) => void;
	corner: ReactNode;
}

const LABEL = 180;
const GUTTER = 12;
const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));
const stamp = (s: number) =>
	`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function drag(event: PointerEvent, move: (dx: number) => void) {
	event.preventDefault();
	event.stopPropagation();
	const origin = event.clientX;
	const onMove = (next: globalThis.PointerEvent) =>
		move(next.clientX - origin);
	const onUp = () => {
		window.removeEventListener("pointermove", onMove);
		window.removeEventListener("pointerup", onUp);
		window.removeEventListener("pointercancel", onUp);
	};
	window.addEventListener("pointermove", onMove);
	window.addEventListener("pointerup", onUp);
	window.addEventListener("pointercancel", onUp);
}

function Row({
	label,
	className,
	controls,
	children,
}: {
	label: string;
	className: string;
	controls: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className={`flex border-t border-white/[0.06] ${className}`}>
			<div
				className="sticky left-0 z-30 flex shrink-0 items-center justify-between bg-[#131317] px-3 text-[11px] font-semibold tracking-wide text-white/50"
				style={{ width: LABEL }}
			>
				{label}
				<div className="flex">{controls}</div>
			</div>
			<div className="relative flex-1" style={{ marginLeft: GUTTER }}>
				{children}
			</div>
		</div>
	);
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
}: Props) {
	const step = pps >= 80 ? 1 : pps >= 30 ? 2 : pps >= 15 ? 5 : 10;
	const ticks = Array.from(
		{ length: Math.floor(duration / step) + 1 },
		(_, i) => i * step,
	);
	const lastEnd = Math.max(0, ...zooms.map((z) => z.end));

	function scrub(event: PointerEvent<HTMLDivElement>) {
		const box = event.currentTarget.getBoundingClientRect();
		const x0 = event.clientX;
		const at = (x: number) =>
			onSeek(clamp((x - box.left) / pps, 0, duration));
		at(x0);
		drag(event, (dx) => at(x0 + dx));
	}

	const handle =
		"absolute inset-y-0 z-10 w-2 cursor-ew-resize touch-none bg-white/50 transition hover:bg-white";

	return (
		<div className="min-h-0 flex-1 overflow-auto">
			<div
				className="relative min-w-full select-none"
				style={{ width: LABEL + GUTTER + duration * pps + 130 }}
			>
				<div className="sticky top-0 z-30 flex h-9 bg-[#131317]">
					<div
						className="sticky left-0 z-30 flex shrink-0 items-center justify-between gap-2 bg-[#131317] px-2 text-[11px] text-white/60"
						style={{ width: LABEL }}
					>
						{corner}
					</div>
					<div
						className="relative cursor-col-resize touch-none bg-[radial-gradient(circle,rgba(255,255,255,0.2)_1px,transparent_1.5px)] bg-[length:12px_100%]"
						style={{ marginLeft: GUTTER, width: duration * pps }}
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

				<Row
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
									className={`${handle} left-0`}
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
									className={`${handle} right-0`}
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
				</Row>

				<Row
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
										e.currentTarget.getBoundingClientRect()
											.left) /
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
									width: Math.max(
										12,
										(zoom.end - zoom.start) * pps,
									),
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
										className={`${handle} right-0`}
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
				</Row>

				<div
					className="pointer-events-none absolute bottom-0 top-8 z-20 w-0.5 -translate-x-1/2 bg-orange-500"
					style={{ left: LABEL + GUTTER + time * pps }}
				/>
			</div>
		</div>
	);
}
