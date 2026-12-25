"use client";

import { motion } from "framer-motion";
import type { ComponentType } from "react";
import { features } from "../constants/content";
import { listContainer, listItem } from "../constants/motion";
import type { FeaturePreview } from "../types";
import { SectionHeading } from "./SectionHeading";
import {
	ExportPreview,
	FramingPreview,
	ZoomPreview,
} from "./ShowcasePreviews";

const previews: Record<FeaturePreview, ComponentType> = {
	zoom: ZoomPreview,
	framing: FramingPreview,
	export: ExportPreview,
};

export function Features() {
	return (
		<section
			id="features"
			className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 pt-20"
		>
			<p className="mx-auto mb-4 w-fit rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-[11px] uppercase tracking-widest text-indigo-300">
				Features • The studio engine
			</p>
			<SectionHeading
				accent="clarity."
				sub="Every detail tuned for crisp demos, product launches, and tutorials."
			>
				Crafted for effortless
			</SectionHeading>
			<motion.div
				variants={listContainer}
				initial="hidden"
				whileInView="show"
				viewport={{ once: true, margin: "-80px" }}
				className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3"
			>
				{features.map(({ title, text, Icon, preview }) => {
					const Preview = previews[preview];
					return (
						<motion.article
							key={title}
							variants={listItem}
							className="rounded-[20px] border border-white/10 bg-[#111116] p-5"
						>
							<div className="flex gap-3">
								<Icon
									aria-hidden
									className="size-9 shrink-0 rounded-lg bg-white/[0.06] p-2 text-indigo-300"
								/>
								<div>
									<h3 className="text-sm font-medium">{title}</h3>
									<p className="mt-1 text-xs text-zinc-400">{text}</p>
								</div>
							</div>
							<Preview />
						</motion.article>
					);
				})}
			</motion.div>
		</section>
	);
}
