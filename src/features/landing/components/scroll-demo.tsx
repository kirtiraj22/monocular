"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { DemoFrame } from "./demo-frame";
import { Highlight } from "./ui";

const ticks = ["0:00", "0:02", "0:04", "0:06", "0:08", "0:10"];

export function ScrollDemo() {
	const target = useRef<HTMLElement>(null);
	const { scrollYProgress } = useScroll({
		target,
		offset: ["start start", "end end"],
	});
	const scale = useTransform(
		scrollYProgress,
		[0.2, 0.38, 0.62, 0.8],
		[1, 2, 2, 1],
	);
	const head = useTransform(scrollYProgress, [0.05, 0.95], ["0%", "100%"]);
	const block = useTransform(scale, [1, 2], [0.55, 1]);
	const readout = useTransform(scale, (value) => `Zoom ${value.toFixed(1)}×`);

	return (
		<section
			ref={target}
			id="timeline"
			className="relative h-[260vh] bg-linear-to-b from-sky to-[#a9d6f5] text-ink"
		>
			<div className="sticky top-0 flex h-svh flex-col justify-center gap-8 overflow-hidden px-5 py-10">
				<div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
					<div className="rotate-1 rounded-[2rem] bg-white p-3 shadow-card">
						<DemoFrame
							backdrop="Ocean"
							windowBar
							scale={scale}
							className="aspect-video w-full"
						/>
					</div>
					<div>
						<Highlight className="rotate-1">
							Scroll to steer
						</Highlight>
						<h2 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,5rem)] font-black leading-[0.92] tracking-[-0.03em]">
							Point the camera at the story.
						</h2>
						<p className="mt-4 max-w-md text-lg text-ink/80">
							Drop a zoom on the timeline, drag it into place,
							click the preview to aim it. It eases in and out on
							its own.
						</p>
						<motion.p className="mt-5 inline-block rounded-full bg-ink px-4 py-2 font-semibold tabular-nums text-cream">
							{readout}
						</motion.p>
					</div>
				</div>
				<div className="mx-auto w-full max-w-6xl rounded-3xl bg-white p-4 shadow-card">
					<div className="relative">
						<div className="flex justify-between border-b border-neutral-200 pb-1 text-xs font-semibold text-neutral-500">
							{ticks.map((tick) => (
								<span key={tick}>{tick}</span>
							))}
						</div>
						<div className="mt-2 h-10 rounded-xl bg-ink" />
						<div className="relative mt-2 h-10 rounded-xl bg-neutral-100">
							<motion.div
								style={{ opacity: block }}
								className="absolute inset-y-1.5 left-[30%] w-[36%] rounded-lg bg-leaf px-3 text-sm font-bold leading-7 text-white"
							>
								2.0×
							</motion.div>
						</div>
						<motion.div
							style={{ left: head }}
							className="absolute -bottom-1 -top-1 w-0.5 rounded-full bg-orange-500"
						/>
					</div>
				</div>
			</div>
		</section>
	);
}
