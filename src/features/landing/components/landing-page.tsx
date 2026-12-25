"use client";

import { MotionConfig, motion } from "framer-motion";
import { Aperture, ArrowRight, Upload } from "lucide-react";
import Link from "next/link";
import { ShowcaseRail } from "./mockups";
import { Features, Pricing, serif } from "./sections";

const MotionLink = motion.create(Link);

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];
const press = { type: "spring", stiffness: 400, damping: 17 } as const;

const heroContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08, delayChildren: 0.12 } },
};

const heroItem = {
	hidden: { opacity: 0, y: 16 },
	show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};

const ctaRow = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08 } },
};

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400";
const navLink = `rounded-full text-zinc-300 no-underline transition hover:text-white ${focus}`;
const cta = `flex items-center gap-2 rounded-full px-5 py-2.5 font-medium no-underline transition ${focus}`;

/** Point these at real pages before launch. */
const footerLinks = [
	{ label: "Privacy", href: "/privacy" },
	{ label: "Terms", href: "/terms" },
	{ label: "Twitter", href: "https://x.com" },
];

export function LandingPage() {
	return (
		<MotionConfig reducedMotion="user">
			{/* overflow-x-clip, not hidden: "hidden" would stop the navbar from sticking. */}
			<div className="relative isolate min-h-screen overflow-x-clip bg-[#070709] pt-5 font-sans text-white">
				<div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgba(99,102,241,0.22),transparent_70%)]" />
				<div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(1px_1px_at_20px_30px,rgba(255,255,255,0.5),transparent),radial-gradient(1px_1px_at_130px_110px,rgba(255,255,255,0.3),transparent)] bg-[length:220px_180px] [mask-image:linear-gradient(#000,transparent)]" />

				<motion.header
					initial={{ y: -12, opacity: 0 }}
					animate={{ y: 0, opacity: 1 }}
					transition={{ duration: 0.55, ease }}
					className="sticky top-5 z-50 flex justify-center px-4"
				>
					<nav aria-label="Main" className="flex items-center gap-4 whitespace-nowrap rounded-full border border-white/10 bg-[#131317]/75 px-5 py-2.5 text-sm shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md sm:gap-6">
						<a href="#features" className={navLink}>Features</a>
						<a href="#workflow" className={`hidden sm:block ${navLink}`}>Workflow</a>
						<Link href="/" aria-label="Monocular home" className={`rounded-full border border-indigo-400/40 bg-indigo-500/20 p-1.5 no-underline shadow-[0_0_18px_rgba(99,102,241,0.5)] ${focus}`}>
							<Aperture className="size-5 text-indigo-200" />
						</Link>
						<a href="#specs" className={`hidden sm:block ${navLink}`}>Specs</a>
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

				<main>
					<motion.section
						variants={heroContainer}
						initial="hidden"
						animate="show"
						className="mx-auto max-w-4xl px-4 pb-12 pt-14 text-center"
					>
						<motion.h1 variants={heroItem} className={`text-5xl leading-[1.08] md:text-6xl ${serif}`}>
							Screen recordings that look like <span className="italic font-normal">studio productions.</span>
						</motion.h1>
						<motion.p variants={heroItem} className="mx-auto mt-4 max-w-lg text-sm text-zinc-400 md:text-base">
							Capture your screen, apply smooth cinematic zooms, and export crisp 1080p videos right in your browser.
						</motion.p>
						<motion.div variants={ctaRow} className="mt-7 flex flex-wrap items-center justify-center gap-3">
							<MotionLink
								href="/editor"
								variants={heroItem}
								whileHover={{ scale: 1.03 }}
								whileTap={{ scale: 0.97 }}
								transition={press}
								className={`bg-white text-black hover:bg-zinc-200 ${cta}`}
							>
								<span aria-hidden className="size-2 rounded-full bg-red-500" /> Record Screen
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

					<ShowcaseRail />

					<ul id="specs" className="flex scroll-mt-24 flex-wrap justify-center gap-x-4 gap-y-2 px-4 py-10 text-xs tracking-wide text-zinc-500">
						{["Powered by WebCodecs", "60FPS Canvas Render", "Zero Upload Latency", "Instant MP4 Export"].map((spec) => (
							<li key={spec} className="flex gap-4 [&:not(:first-child)]:before:content-['•']">{spec}</li>
						))}
					</ul>

					<Features />
					<Pricing />
				</main>

				<footer className="mt-20 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/[0.06] px-4 pb-20 pt-8 text-xs text-zinc-500">
					<span>Monocular</span>
					<span>Built for creators</span>
					{footerLinks.map((link) => (
						<Link key={link.label} href={link.href} className={`no-underline hover:text-white ${focus}`}>{link.label}</Link>
					))}
				</footer>
			</div>
		</MotionConfig>
	);
}
