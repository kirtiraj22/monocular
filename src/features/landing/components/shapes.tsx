"use client";

import { motion } from "framer-motion";
import { cx } from "../../../lib/cx";
import { shapes } from "../content";
import { DemoFrame } from "./demo-frame";
import { Highlight, Reveal } from "./ui";

export function Shapes() {
	return (
		<section id="shapes" className="bg-cream py-24 text-ink sm:py-32">
			<div className="mx-auto max-w-6xl px-5">
				<Reveal className="mx-auto max-w-2xl text-center">
					<Highlight className="-rotate-2">One take</Highlight>
					<h2 className="mt-4 font-display text-[clamp(2.6rem,6vw,5.5rem)] font-black leading-[0.92] tracking-[-0.03em]">
						Every feed gets its own cut.
					</h2>
					<p className="mt-5 text-lg text-ink/75">
						Switch the shape and the preview matches the export.
						720p versions are 1280 × 720, 720 × 720 and 720 × 1280.
					</p>
				</Reveal>
				<div className="mt-16 flex flex-wrap items-end justify-center gap-10 sm:gap-14">
					{shapes.map(
						({ ratio, size, backdrop, frame, tilt }, index) => (
							<Reveal key={ratio} delay={index * 0.12}>
								<motion.figure
									whileHover={{
										rotate: 0,
										y: -12,
										scale: 1.04,
									}}
									transition={{
										type: "spring",
										stiffness: 200,
										damping: 16,
									}}
									className={cx(
										"rounded-2xl bg-white p-2 shadow-card",
										tilt,
									)}
								>
									<DemoFrame
										backdrop={backdrop}
										windowBar={ratio === "16:9"}
										className={frame}
									/>
									<figcaption className="px-2 pb-1 pt-3">
										<b className="block font-display text-2xl font-black">
											{ratio}
										</b>
										<span className="text-sm text-ink/60">
											{size}
										</span>
									</figcaption>
								</motion.figure>
							</Reveal>
						),
					)}
				</div>
			</div>
		</section>
	);
}
