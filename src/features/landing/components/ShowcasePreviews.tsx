"use client";

import { Plus } from "lucide-react";
import { swatches } from "../constants/content";
import { well, zoomPill } from "../constants/styles";

interface SwatchesProps {
	tile?: string;
	selected?: number;
	onSelect?: (index: number) => void;
}

export function Swatches({
	tile = "h-10",
	selected = 0,
	onSelect,
}: SwatchesProps) {
	return (
		<div className="grid grid-cols-4 gap-2">
			{swatches.map((swatch, i) => {
				const active = selected === i;
				const className = `rounded-lg ${tile} ${swatch.className} ${active ? "ring-2 ring-white/80" : ""}`;
				if (!onSelect) return <span key={swatch.name} className={className} />;
				return (
					<button
						key={swatch.name}
						type="button"
						aria-label={`Use ${swatch.name} backdrop`}
						aria-pressed={active}
						onClick={() => onSelect(i)}
						className={`${className} cursor-pointer transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400`}
					/>
				);
			})}
		</div>
	);
}

interface SliderProps {
	label: string;
	fill: string;
}

export function Slider({ label, fill }: SliderProps) {
	return (
		<div className="space-y-1.5">
			<p>{label}</p>
			<div className="h-1 rounded-full bg-white/10">
				<div
					className={`relative h-full rounded-full bg-indigo-400 after:absolute after:-right-1.5 after:-top-1 after:size-3 after:rounded-full after:bg-white ${fill}`}
				/>
			</div>
		</div>
	);
}

interface ToggleProps {
	label: string;
	on?: boolean;
}

export function Toggle({ label, on = true }: ToggleProps) {
	return (
		<div className="flex items-center justify-between gap-2">
			{label}
			<span
				className={`flex h-3.5 w-6 shrink-0 rounded-full p-0.5 ${on ? "justify-end bg-indigo-500" : "bg-white/15"}`}
			>
				<i className="size-2.5 rounded-full bg-white" />
			</span>
		</div>
	);
}

interface TracksProps {
	second?: boolean;
}

export function Tracks({ second = true }: TracksProps) {
	return (
		<div className="relative space-y-1 pl-2 text-[9px]">
			<div className="flex justify-between text-zinc-600">
				{["0:00", "0:10", "0:20", "0:30", "0:39"].map((t) => (
					<span key={t}>{t}</span>
				))}
			</div>
			<div className="rounded-md bg-violet-600/80 px-2 py-1">Video</div>
			<div className="h-4 rounded-md bg-violet-900/60 bg-[repeating-linear-gradient(90deg,rgba(196,181,253,0.45)_0_1px,transparent_1px_4px)]" />
			<div className="flex justify-around rounded-md bg-white/[0.03] py-0.5">
				<span className={zoomPill}>
					<Plus className="size-2.5" />
					Zoom 1
				</span>
				{second && (
					<span className={zoomPill}>
						<Plus className="size-2.5" />
						Zoom 2
					</span>
				)}
			</div>
			<i className="absolute inset-y-0 left-1 w-px bg-orange-500 before:absolute before:-left-[3px] before:top-0 before:size-[7px] before:rounded-full before:bg-orange-500" />
		</div>
	);
}

export function AppWindow() {
	return (
		<div className="w-full overflow-hidden rounded-md border border-white/10 bg-[#17171b] shadow-2xl">
			<div className="flex gap-1 border-b border-white/10 p-1.5">
				{["bg-red-400", "bg-amber-400", "bg-green-400"].map((c) => (
					<i key={c} className={`size-1.5 rounded-full ${c}`} />
				))}
			</div>
			<div className="grid aspect-[16/8] grid-cols-[1fr_2fr_2fr] gap-1 p-1.5">
				{[0, 1, 2].map((col) => (
					<div key={col} className="space-y-1.5 rounded bg-white/[0.04] p-1.5">
						{["w-full", "w-3/4", "w-5/6", "w-1/2"].map((w) => (
							<i
								key={w}
								className={`block h-1 rounded-full bg-white/15 ${w}`}
							/>
						))}
					</div>
				))}
			</div>
		</div>
	);
}

export function ZoomPreview() {
	return (
		<div aria-hidden className={`relative ${well}`}>
			<svg
				viewBox="0 0 200 60"
				preserveAspectRatio="none"
				className="h-16 w-full fill-none stroke-indigo-400"
			>
				<path d="M0 48H80C105 48 110 14 135 14H200" strokeWidth="2" />
			</svg>
			<span className="absolute right-6 top-2 rounded-md border border-white/10 bg-[#24242c] px-2 py-1 text-white">
				Zoom 1.5x
			</span>
			<i className="absolute inset-y-0 left-[42%] w-px bg-orange-500" />
			<div className="mt-3 flex justify-between">
				<span className={zoomPill}>
					<Plus className="size-2.5" />
					Zoom 1
				</span>
				<span className={zoomPill}>
					<Plus className="size-2.5" />
					Zoom 2
				</span>
			</div>
		</div>
	);
}

export function FramingPreview() {
	return (
		<div aria-hidden className={`space-y-2.5 ${well}`}>
			<Swatches tile="h-7" />
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Slider label="Padding: 48px" fill="w-1/2" />
					<Slider label="Corner Radius: 16px" fill="w-1/3" />
				</div>
				<div className="space-y-3">
					<Toggle label="Shadow" />
					<Toggle label="Show Decoration" />
				</div>
			</div>
		</div>
	);
}

export function ExportPreview() {
	return (
		<div
			aria-hidden
			className={`flex flex-col justify-center gap-3 text-center ${well}`}
		>
			<span className="mx-auto rounded-full bg-white/10 px-3 py-1 text-white">
				1080p • 60FPS • 0ms Upload
			</span>
			<div className="h-6 rounded-md bg-[repeating-linear-gradient(90deg,rgba(165,180,252,0.4)_0_1px,transparent_1px_5px)]" />
			<span className="rounded-full bg-white py-1.5 font-semibold text-black">
				Export MP4
			</span>
		</div>
	);
}
