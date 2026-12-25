"use client";

import { motion } from "framer-motion";
import { Aperture, Pause, Play, Plus } from "lucide-react";
import { useState } from "react";

const swatches = [
	{ name: "Aurora", className: "bg-gradient-to-br from-fuchsia-400 via-indigo-500 to-teal-400" },
	{ name: "Blossom", className: "bg-gradient-to-br from-pink-200 via-fuchsia-400 to-sky-400" },
	{ name: "Ember", className: "bg-gradient-to-br from-amber-200 via-pink-400 to-indigo-500" },
	{ name: "Twilight", className: "bg-gradient-to-br from-sky-400 via-indigo-500 to-rose-400" },
] as const;

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];
const hoverSpring = { type: "spring", stiffness: 300, damping: 25 } as const;

const railContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.1, delayChildren: 0.18 } },
};

const railCard = {
	hidden: { opacity: 0, y: 24, scale: 0.98 },
	show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease } },
};

function Swatches({
	tile = "h-10",
	selected = 0,
	onSelect,
}: {
	tile?: string;
	selected?: number;
	onSelect?: (index: number) => void;
}) {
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

function Slider({ label, fill }: { label: string; fill: string }) {
	return (
		<div className="space-y-1.5">
			<p>{label}</p>
			<div className="h-1 rounded-full bg-white/10">
				<div className={`relative h-full rounded-full bg-indigo-400 after:absolute after:-right-1.5 after:-top-1 after:size-3 after:rounded-full after:bg-white ${fill}`} />
			</div>
		</div>
	);
}

function Toggle({ label, on = true }: { label: string; on?: boolean }) {
	return (
		<div className="flex items-center justify-between gap-2">
			{label}
			<span className={`flex h-3.5 w-6 shrink-0 rounded-full p-0.5 ${on ? "justify-end bg-indigo-500" : "bg-white/15"}`}>
				<i className="size-2.5 rounded-full bg-white" />
			</span>
		</div>
	);
}

const zoomPill = "flex items-center gap-1 rounded-md bg-cyan-500/40 px-2 py-1 text-cyan-50 shadow-[0_0_12px_rgba(34,211,238,0.3)]";

function Tracks({ second = true }: { second?: boolean }) {
	return (
		<div className="relative space-y-1 pl-2 text-[9px]">
			<div className="flex justify-between text-zinc-600">
				{["0:00", "0:10", "0:20", "0:30", "0:39"].map((t) => <span key={t}>{t}</span>)}
			</div>
			<div className="rounded-md bg-violet-600/80 px-2 py-1">Video</div>
			<div className="h-4 rounded-md bg-violet-900/60 bg-[repeating-linear-gradient(90deg,rgba(196,181,253,0.45)_0_1px,transparent_1px_4px)]" />
			<div className="flex justify-around rounded-md bg-white/[0.03] py-0.5">
				<span className={zoomPill}><Plus className="size-2.5" />Zoom 1</span>
				{second && <span className={zoomPill}><Plus className="size-2.5" />Zoom 2</span>}
			</div>
			<i className="absolute inset-y-0 left-1 w-px bg-orange-500 before:absolute before:-left-[3px] before:top-0 before:size-[7px] before:rounded-full before:bg-orange-500" />
		</div>
	);
}

function AppWindow() {
	return (
		<div className="w-full overflow-hidden rounded-md border border-white/10 bg-[#17171b] shadow-2xl">
			<div className="flex gap-1 border-b border-white/10 p-1.5">
				{["bg-red-400", "bg-amber-400", "bg-green-400"].map((c) => <i key={c} className={`size-1.5 rounded-full ${c}`} />)}
			</div>
			<div className="grid aspect-[16/8] grid-cols-[1fr_2fr_2fr] gap-1 p-1.5">
				{[0, 1, 2].map((col) => (
					<div key={col} className="space-y-1.5 rounded bg-white/[0.04] p-1.5">
						{["w-full", "w-3/4", "w-5/6", "w-1/2"].map((w) => <i key={w} className={`block h-1 rounded-full bg-white/15 ${w}`} />)}
					</div>
				))}
			</div>
		</div>
	);
}

const side = "hidden rounded-[20px] border border-white/[0.07] bg-[#111115]/90 p-4 text-[11px] text-zinc-400 sm:block lg:col-span-3";

export function ShowcaseRail() {
	const [backdrop, setBackdrop] = useState(0);
	const activeSwatch = swatches[backdrop].className;

	return (
		<motion.div
			id="workflow"
			variants={railContainer}
			initial="hidden"
			animate="show"
			className="mx-auto mt-4 grid max-w-[1400px] scroll-mt-24 grid-cols-1 items-center gap-5 px-4 sm:grid-cols-2 lg:grid-cols-12"
		>
			<motion.div
				variants={railCard}
				transition={hoverSpring}
				whileHover={{ y: -6, scale: 1.015 }}
				className={side}
			>
				<p className="mb-2">Backdrops</p>
				<Swatches selected={backdrop} onSelect={setBackdrop} />
				<p className="mb-2 mt-4">Zoom</p>
				<div className={`rounded-xl p-4 ${activeSwatch}`}><AppWindow /></div>
				<p className="mt-3 text-center">Padding 48px</p>
			</motion.div>

			<motion.div
				variants={railCard}
				transition={hoverSpring}
				whileHover={{ y: -6, scale: 1.015 }}
				className="min-w-0 rounded-[22px] border border-white/[0.12] bg-[#131317] p-3.5 text-[10px] text-zinc-400 shadow-[0_0_80px_-15px_rgba(99,102,241,0.3)] sm:order-first sm:col-span-2 lg:order-none lg:col-span-6"
			>
				<div className="mb-3 flex items-center justify-between">
					<span className="flex items-center gap-1 font-medium text-white"><Aperture className="size-3.5 text-indigo-400" />Monocular</span>
					<span className="hidden sm:block">Projects / demo.mp4</span>
					<span className="rounded-md bg-white px-2.5 py-1 font-medium text-black">Export</span>
				</div>
				<div className="flex gap-3">
					<div className="flex min-w-0 flex-1 flex-col justify-center gap-2 rounded-xl bg-black/30 p-3">
						<div className={`rounded-lg px-[12%] pb-3 pt-6 ${activeSwatch}`}>
							<AppWindow />
							<div className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full bg-black/55 px-3 py-1 tabular-nums text-white backdrop-blur">
								<Play className="size-2.5 fill-current" /><Pause className="size-2.5 fill-current" />00:00.0 / 00:39.9
							</div>
						</div>
					</div>
					<div className="hidden w-28 space-y-3 md:block">
						<p>Background</p>
						<Swatches tile="h-5" selected={backdrop} onSelect={setBackdrop} />
						<Slider label="Padding" fill="w-1/2" />
						<Slider label="Corner radius" fill="w-1/4" />
						<Toggle label="Shadow" />
						<Toggle label="Window bar" on={false} />
					</div>
				</div>
				<div className="mt-3 border-t border-white/10 pt-2"><Tracks /></div>
			</motion.div>

			<motion.div
				aria-hidden
				variants={railCard}
				transition={hoverSpring}
				whileHover={{ y: -6, scale: 1.015 }}
				className={side}
			>
				<p className="mb-3 flex items-center gap-1 text-white"><Aperture className="size-3.5 text-indigo-400" />Monocular</p>
				<div className="grid aspect-video place-items-center rounded-xl bg-black/40">
					<span className="rounded-lg border border-white/10 bg-white/10 px-3 py-1.5 text-sm text-white">1080p 60fps</span>
				</div>
				<p className="my-3 tabular-nums">00:00 / 00:39</p>
				<Tracks second={false} />
			</motion.div>
		</motion.div>
	);
}

const well = "mt-5 h-32 overflow-hidden rounded-xl border border-white/[0.07] bg-black/30 p-3 text-[10px] text-zinc-400";

export function ZoomPreview() {
	return (
		<div aria-hidden className={`relative ${well}`}>
			<svg viewBox="0 0 200 60" preserveAspectRatio="none" className="h-16 w-full fill-none stroke-indigo-400">
				<path d="M0 48H80C105 48 110 14 135 14H200" strokeWidth="2" />
			</svg>
			<span className="absolute right-6 top-2 rounded-md border border-white/10 bg-[#24242c] px-2 py-1 text-white">Zoom 1.5x</span>
			<i className="absolute inset-y-0 left-[42%] w-px bg-orange-500" />
			<div className="mt-3 flex justify-between">
				<span className={zoomPill}><Plus className="size-2.5" />Zoom 1</span>
				<span className={zoomPill}><Plus className="size-2.5" />Zoom 2</span>
			</div>
		</div>
	);
}

export function FramingPreview() {
	return (
		<div aria-hidden className={`space-y-2.5 ${well}`}>
			<Swatches tile="h-7" />
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2"><Slider label="Padding: 48px" fill="w-1/2" /><Slider label="Corner Radius: 16px" fill="w-1/3" /></div>
				<div className="space-y-3"><Toggle label="Shadow" /><Toggle label="Show Decoration" /></div>
			</div>
		</div>
	);
}

export function ExportPreview() {
	return (
		<div aria-hidden className={`flex flex-col justify-center gap-3 text-center ${well}`}>
			<span className="mx-auto rounded-full bg-white/10 px-3 py-1 text-white">1080p • 60FPS • 0ms Upload</span>
			<div className="h-6 rounded-md bg-[repeating-linear-gradient(90deg,rgba(165,180,252,0.4)_0_1px,transparent_1px_5px)]" />
			<span className="rounded-full bg-white py-1.5 font-semibold text-black">Export MP4</span>
		</div>
	);
}
