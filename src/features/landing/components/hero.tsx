"use client";

import { motion, type Variants } from "framer-motion";
import { cx } from "../../../lib/cx";
import { heroCards } from "../content";
import { DemoFrame } from "./demo-frame";
import { Nav } from "./nav";
import { ButtonLink, Highlight } from "./ui";

const stagger: Variants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } },
};
const rise: Variants = {
	hidden: { y: "110%" },
	show: { y: 0, transition: { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] } },
};
const fade: Variants = {
	hidden: { opacity: 0, y: 18 },
	show: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};
const card: Variants = {
	hidden: (tilt: number) => ({ y: 140, opacity: 0, rotate: tilt * 2.5 }),
	show: (tilt: number) => ({
		y: 0,
		opacity: 1,
		rotate: tilt,
		transition: { type: "spring", stiffness: 70, damping: 14 },
	}),
};

export function Hero() {
	return (
		<section className="relative isolate flex min-h-svh flex-col overflow-hidden bg-sky text-white">
			<img
				src="/hero.jpg"
				alt=""
				aria-hidden
				className="absolute inset-0 -z-20 size-full object-cover object-[50%_70%]"
			/>
			<div className="absolute inset-0 -z-10 bg-linear-to-b from-ink/40 via-transparent to-ink/30" />
			<Nav />
			<motion.div
				variants={stagger}
				initial="hidden"
				animate="show"
				className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-5 pb-10 pt-24 text-center sm:pt-28"
			>
				<motion.div variants={fade}>
					<Highlight className="-rotate-2">Your product</Highlight>
				</motion.div>
				<h1 className="mt-3 font-display text-[clamp(2.7rem,7.6vw,7.25rem)] font-black leading-[0.88] tracking-[-0.035em] drop-shadow-[0_6px_24px_rgb(14_27_19/0.5)]">
					{["looks better", "than your demo."].map((line) => (
						<span
							key={line}
							className="block overflow-hidden pb-[0.1em] sm:whitespace-nowrap"
						>
							<motion.span variants={rise} className="block">
								{line}
							</motion.span>
						</span>
					))}
				</h1>
				<motion.div variants={fade} className="mt-4">
					<Highlight className="rotate-1">
						Fix that inside a browser tab.
					</Highlight>
				</motion.div>
				<motion.p
					variants={fade}
					className="mt-4 max-w-xl text-base font-medium drop-shadow-[0_2px_10px_rgb(14_27_19/0.7)] sm:text-xl"
				>
					Monocular turns a rough screen recording into a demo you’d
					be proud to post. Backdrop, eased zooms, a tight trim, any
					shape. Nothing leaves your machine.
				</motion.p>
				<motion.div
					variants={fade}
					className="mt-7 flex flex-col items-center gap-3"
				>
					<ButtonLink href="/editor" size="lg">
						Open the editor
					</ButtonLink>
					<p className="text-sm font-semibold drop-shadow-[0_2px_8px_rgb(14_27_19/0.7)]">
						Free · No upload · No watermark · Chrome or Edge on
						desktop
					</p>
				</motion.div>
				<motion.ul
					variants={{
						hidden: {},
						show: { transition: { staggerChildren: 0.14 } },
					}}
					className="mt-12 flex items-end justify-center"
				>
					{heroCards.map(
						(
							{ backdrop, label, tilt, frame, windowBar, extra },
							index,
						) => (
							<motion.li
								key={label}
								custom={tilt}
								variants={card}
								whileHover={{ rotate: 0, y: -14, scale: 1.05 }}
								className={cx(
									"relative list-none hover:z-30",
									extra,
								)}
							>
								<motion.figure
									animate={{ y: [0, -9, 0] }}
									transition={{
										duration: 5 + index,
										repeat: Infinity,
										ease: "easeInOut",
									}}
									className="relative rounded-2xl bg-white p-2 shadow-card"
								>
									<DemoFrame
										backdrop={backdrop}
										windowBar={windowBar}
										className={frame}
									/>
									<figcaption className="absolute -bottom-3 left-3">
										<Highlight className="text-xs sm:text-sm">
											{label}
										</Highlight>
									</figcaption>
								</motion.figure>
							</motion.li>
						),
					)}
				</motion.ul>
			</motion.div>
		</section>
	);
}
