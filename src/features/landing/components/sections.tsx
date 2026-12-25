"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check, Cpu, MousePointer2, Palette } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ExportPreview, FramingPreview, ZoomPreview } from "./mockups";

const MotionLink = motion.create(Link);

export const serif = "font-[family-name:var(--font-display)] font-normal tracking-tight";

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];
const press = { type: "spring", stiffness: 400, damping: 17 } as const;

const listContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08 } },
};

const listItem = {
	hidden: { opacity: 0, y: 20 },
	show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};

/** Replace with your checkout URL once billing exists. */
const PRO_URL = "#pricing";

const features = [
	{ title: "Spring-Physics Auto-Zoom", text: "Auto-follow clicks with smooth bezier curve easing.", Icon: MousePointer2, Preview: ZoomPreview },
	{ title: "Studio Framing & Backdrops", text: "Vibrant gradient presets, padding and corner radius.", Icon: Palette, Preview: FramingPreview },
	{ title: "Local WebCodecs Engine", text: "Render 1080p 60fps MP4s right in your browser.", Icon: Cpu, Preview: ExportPreview },
];

const plans = [
	{ name: "Starter", price: "$0", period: "forever", pro: false, cta: "Start Free", href: "/editor", blurb: "Essential screen recording for individual creators.",
		items: ["Unlimited browser recordings", "720p & 1080p MP4 export", "Custom gradient backdrops", "100% client-side WebCodecs"] },
	{ name: "Studio Pro", price: "$12", period: "/ month", pro: true, cta: "Upgrade to Pro", href: PRO_URL, blurb: "The complete browser studio for professional teams.",
		items: ["4K 60fps WebCodecs export", "Spring-physics auto-zoom presets", "Custom brand wallpapers & cursor styles", "No watermarks & priority encoding", "Custom aspect ratios & templates"] },
];

function Heading({ children, accent, sub }: { children: ReactNode; accent: string; sub: string }) {
	return (
		<div className="text-center">
			<h2 className={`text-4xl md:text-5xl ${serif}`}>{children} <span className="italic font-normal">{accent}</span></h2>
			<p className="mt-3 text-sm text-zinc-400 md:text-base">{sub}</p>
		</div>
	);
}

export function Features() {
	return (
		<section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 pt-20">
			<p className="mx-auto mb-4 w-fit rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-[11px] uppercase tracking-widest text-indigo-300">Features • The studio engine</p>
			<Heading accent="clarity." sub="Every detail tuned for crisp demos, product launches, and tutorials.">Crafted for effortless</Heading>
			<motion.div
				variants={listContainer}
				initial="hidden"
				whileInView="show"
				viewport={{ once: true, margin: "-80px" }}
				className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3"
			>
				{features.map(({ title, text, Icon, Preview }) => (
					<motion.article key={title} variants={listItem} className="rounded-[20px] border border-white/10 bg-[#111116] p-5">
						<div className="flex gap-3">
							<Icon aria-hidden className="size-9 shrink-0 rounded-lg bg-white/[0.06] p-2 text-indigo-300" />
							<div>
								<h3 className="text-sm font-medium">{title}</h3>
								<p className="mt-1 text-xs text-zinc-400">{text}</p>
							</div>
						</div>
						<Preview />
					</motion.article>
				))}
			</motion.div>
		</section>
	);
}

export function Pricing() {
	return (
		<section id="pricing" className="mx-auto max-w-4xl scroll-mt-24 px-4 pt-16">
			<Heading accent="pricing." sub="Start free right in your browser. Upgrade anytime for studio-grade extras.">Simple, transparent</Heading>
			<motion.div
				variants={listContainer}
				initial="hidden"
				whileInView="show"
				viewport={{ once: true, margin: "-80px" }}
				className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2"
			>
				{plans.map((plan) => (
					<motion.article key={plan.name} variants={listItem} className={`relative flex flex-col rounded-[22px] border p-7 ${plan.pro ? "border-indigo-400/40 bg-[#14141B] shadow-[0_0_60px_-15px_rgba(99,102,241,0.35)]" : "border-white/10 bg-[#111116]"}`}>
						{plan.pro && <span className="absolute right-5 top-5 rounded-full bg-indigo-500/25 px-3 py-1 text-[10px] font-semibold tracking-widest text-indigo-200">POPULAR</span>}
						<h3 className="text-zinc-300">{plan.name}</h3>
						<p className="mt-2 text-zinc-400"><span className="text-4xl font-semibold text-white">{plan.price}</span> {plan.period}</p>
						<p className="mt-2 text-xs text-zinc-500">{plan.blurb}</p>
						<ul className="mb-8 mt-6 space-y-2.5 text-sm text-zinc-300">
							{plan.items.map((item) => (
								<li key={item} className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-indigo-300" />{item}</li>
							))}
						</ul>
						<MotionLink
							href={plan.href}
							whileHover={{ scale: 1.03 }}
							whileTap={{ scale: 0.97 }}
							transition={press}
							className={`mt-auto flex items-center justify-center gap-2 rounded-full py-2.5 font-medium no-underline transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 ${plan.pro ? "bg-white text-black hover:bg-zinc-200" : "border border-white/10 bg-white/[0.07] text-white hover:bg-white/[0.12]"}`}
						>
							{plan.cta} {plan.pro && <ArrowRight aria-hidden className="size-4" />}
						</MotionLink>
					</motion.article>
				))}
			</motion.div>
		</section>
	);
}
