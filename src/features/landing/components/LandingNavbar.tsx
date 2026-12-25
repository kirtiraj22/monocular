"use client";

import { motion } from "framer-motion";
import { Aperture, ArrowRight } from "lucide-react";
import Link from "next/link";
import { MotionLink } from "../../../components/ui";
import { ease, press } from "../constants/motion";
import { focus, navLink } from "../constants/styles";

export function LandingNavbar() {
	return (
		<motion.header
			initial={{ y: -12, opacity: 0 }}
			animate={{ y: 0, opacity: 1 }}
			transition={{ duration: 0.55, ease }}
			className="sticky top-5 z-50 flex justify-center px-4"
		>
			<nav
				aria-label="Main"
				className="flex items-center gap-4 whitespace-nowrap rounded-full border border-white/10 bg-[#131317]/75 px-5 py-2.5 text-sm shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md sm:gap-6"
			>
				<a href="#features" className={navLink}>
					Features
				</a>
				<a href="#workflow" className={`hidden sm:block ${navLink}`}>
					Workflow
				</a>
				<Link
					href="/"
					aria-label="Monocular home"
					className={`rounded-full border border-indigo-400/40 bg-indigo-500/20 p-1.5 no-underline shadow-[0_0_18px_rgba(99,102,241,0.5)] ${focus}`}
				>
					<Aperture className="size-5 text-indigo-200" />
				</Link>
				<a href="#specs" className={`hidden sm:block ${navLink}`}>
					Specs
				</a>
				<MotionLink
					href="/editor"
					whileHover={{ scale: 1.03 }}
					whileTap={{ scale: 0.97 }}
					transition={press}
					className={`flex items-center gap-1 ${navLink}`}
				>
					Open Editor <ArrowRight aria-hidden className="size-3.5" />
				</MotionLink>
			</nav>
		</motion.header>
	);
}
