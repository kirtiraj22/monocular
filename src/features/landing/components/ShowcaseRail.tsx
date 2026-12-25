"use client";

import { motion } from "framer-motion";
import { Aperture, Pause, Play } from "lucide-react";
import { useState } from "react";
import { swatches } from "../constants/content";
import { hoverSpring, railCard, railContainer } from "../constants/motion";
import { side } from "../constants/styles";
import {
	AppWindow,
	Slider,
	Swatches,
	Toggle,
	Tracks,
} from "./ShowcasePreviews";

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
				<div className={`rounded-xl p-4 ${activeSwatch}`}>
					<AppWindow />
				</div>
				<p className="mt-3 text-center">Padding 48px</p>
			</motion.div>

			<motion.div
				variants={railCard}
				transition={hoverSpring}
				whileHover={{ y: -6, scale: 1.015 }}
				className="min-w-0 rounded-[22px] border border-white/[0.12] bg-[#131317] p-3.5 text-[10px] text-zinc-400 shadow-[0_0_80px_-15px_rgba(99,102,241,0.3)] sm:order-first sm:col-span-2 lg:order-none lg:col-span-6"
			>
				<div className="mb-3 flex items-center justify-between">
					<span className="flex items-center gap-1 font-medium text-white">
						<Aperture className="size-3.5 text-indigo-400" />
						Monocular
					</span>
					<span className="hidden sm:block">Projects / demo.mp4</span>
					<span className="rounded-md bg-white px-2.5 py-1 font-medium text-black">
						Export
					</span>
				</div>
				<div className="flex gap-3">
					<div className="flex min-w-0 flex-1 flex-col justify-center gap-2 rounded-xl bg-black/30 p-3">
						<div className={`rounded-lg px-[12%] pb-3 pt-6 ${activeSwatch}`}>
							<AppWindow />
							<div className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full bg-black/55 px-3 py-1 tabular-nums text-white backdrop-blur">
								<Play className="size-2.5 fill-current" />
								<Pause className="size-2.5 fill-current" />
								00:00.0 / 00:39.9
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
				<div className="mt-3 border-t border-white/10 pt-2">
					<Tracks />
				</div>
			</motion.div>

			<motion.div
				aria-hidden
				variants={railCard}
				transition={hoverSpring}
				whileHover={{ y: -6, scale: 1.015 }}
				className={side}
			>
				<p className="mb-3 flex items-center gap-1 text-white">
					<Aperture className="size-3.5 text-indigo-400" />
					Monocular
				</p>
				<div className="grid aspect-video place-items-center rounded-xl bg-black/40">
					<span className="rounded-lg border border-white/10 bg-white/10 px-3 py-1.5 text-sm text-white">
						1080p 60fps
					</span>
				</div>
				<p className="my-3 tabular-nums">00:00 / 00:39</p>
				<Tracks second={false} />
			</motion.div>
		</motion.div>
	);
}
