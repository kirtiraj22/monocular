"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { MotionLink } from "../../../components/ui";
import { plans } from "../constants/content";
import { listContainer, listItem, press } from "../constants/motion";
import { SectionHeading } from "./SectionHeading";

export function Pricing() {
	return (
		<section
			id="pricing"
			className="mx-auto max-w-4xl scroll-mt-24 px-4 pt-16"
		>
			<SectionHeading
				accent="pricing."
				sub="Start free right in your browser. Upgrade anytime for studio-grade extras."
			>
				Simple, transparent
			</SectionHeading>
			<motion.div
				variants={listContainer}
				initial="hidden"
				whileInView="show"
				viewport={{ once: true, margin: "-80px" }}
				className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2"
			>
				{plans.map((plan) => (
					<motion.article
						key={plan.name}
						variants={listItem}
						className={`relative flex flex-col rounded-[22px] border p-7 ${plan.pro ? "border-indigo-400/40 bg-[#14141B] shadow-[0_0_60px_-15px_rgba(99,102,241,0.35)]" : "border-white/10 bg-[#111116]"}`}
					>
						{plan.pro && (
							<span className="absolute right-5 top-5 rounded-full bg-indigo-500/25 px-3 py-1 text-[10px] font-semibold tracking-widest text-indigo-200">
								POPULAR
							</span>
						)}
						<h3 className="text-zinc-300">{plan.name}</h3>
						<p className="mt-2 text-zinc-400">
							<span className="text-4xl font-semibold text-white">
								{plan.price}
							</span>{" "}
							{plan.period}
						</p>
						<p className="mt-2 text-xs text-zinc-500">{plan.blurb}</p>
						<ul className="mb-8 mt-6 space-y-2.5 text-sm text-zinc-300">
							{plan.items.map((item) => (
								<li key={item} className="flex gap-2">
									<Check
										aria-hidden
										className="mt-0.5 size-4 shrink-0 text-indigo-300"
									/>
									{item}
								</li>
							))}
						</ul>
						<MotionLink
							href={plan.href}
							whileHover={{ scale: 1.03 }}
							whileTap={{ scale: 0.97 }}
							transition={press}
							className={`mt-auto flex items-center justify-center gap-2 rounded-full py-2.5 font-medium no-underline transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 ${plan.pro ? "bg-white text-black hover:bg-zinc-200" : "border border-white/10 bg-white/[0.07] text-white hover:bg-white/[0.12]"}`}
						>
							{plan.cta}{" "}
							{plan.pro && <ArrowRight aria-hidden className="size-4" />}
						</MotionLink>
					</motion.article>
				))}
			</motion.div>
		</section>
	);
}
