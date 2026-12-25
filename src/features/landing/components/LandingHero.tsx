"use client";

import { motion } from "framer-motion";
import { Upload } from "lucide-react";
import { MotionLink } from "../../../components/ui";
import {
	ctaRow,
	heroContainer,
	heroItem,
	press,
} from "../constants/motion";
import { cta, serif } from "../constants/styles";

export function LandingHero() {
	return (
		<motion.section
			variants={heroContainer}
			initial="hidden"
			animate="show"
			className="mx-auto max-w-4xl px-4 pb-12 pt-14 text-center"
		>
			<motion.h1
				variants={heroItem}
				className={`text-5xl leading-[1.08] md:text-6xl ${serif}`}
			>
				Screen recordings that look like{" "}
				<span className="italic font-normal">studio productions.</span>
			</motion.h1>
			<motion.p
				variants={heroItem}
				className="mx-auto mt-4 max-w-lg text-sm text-zinc-400 md:text-base"
			>
				Capture your screen, apply smooth cinematic zooms, and export crisp
				1080p videos right in your browser.
			</motion.p>
			<motion.div
				variants={ctaRow}
				className="mt-7 flex flex-wrap items-center justify-center gap-3"
			>
				<MotionLink
					href="/editor"
					variants={heroItem}
					whileHover={{ scale: 1.03 }}
					whileTap={{ scale: 0.97 }}
					transition={press}
					className={`bg-white text-black hover:bg-zinc-200 ${cta}`}
				>
					<span aria-hidden className="size-2 rounded-full bg-red-500" />{" "}
					Record Screen
				</MotionLink>
				<MotionLink
					href="/editor"
					variants={heroItem}
					whileHover={{ scale: 1.03 }}
					whileTap={{ scale: 0.97 }}
					transition={press}
					className={`border border-white/10 bg-[#16161C]/90 text-white hover:bg-[#1E1E26] ${cta}`}
				>
					<Upload aria-hidden className="size-4" /> Upload Video
				</MotionLink>
			</motion.div>
		</motion.section>
	);
}
