"use client";

import { MotionConfig } from "framer-motion";
import { specs } from "../constants/content";
import { Features } from "./Features";
import { LandingFooter } from "./LandingFooter";
import { LandingHero } from "./LandingHero";
import { LandingNavbar } from "./LandingNavbar";
import { Pricing } from "./Pricing";
import { ShowcaseRail } from "./ShowcaseRail";

export function LandingPage() {
	return (
		<MotionConfig reducedMotion="user">
			{/* overflow-x-clip, not hidden: "hidden" would stop the navbar from sticking. */}
			<div className="relative isolate min-h-screen overflow-x-clip bg-[#070709] pt-5 font-sans text-white">
				<div
					aria-hidden
					className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgba(99,102,241,0.22),transparent_70%)]"
				/>
				<div
					aria-hidden
					className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(1px_1px_at_20px_30px,rgba(255,255,255,0.5),transparent),radial-gradient(1px_1px_at_130px_110px,rgba(255,255,255,0.3),transparent)] bg-[length:220px_180px] [mask-image:linear-gradient(#000,transparent)]"
				/>

				<LandingNavbar />

				<main>
					<LandingHero />
					<ShowcaseRail />
					<ul
						id="specs"
						className="flex scroll-mt-24 flex-wrap justify-center gap-x-4 gap-y-2 px-4 py-10 text-xs tracking-wide text-zinc-500"
					>
						{specs.map((spec) => (
							<li
								key={spec}
								className="flex gap-4 [&:not(:first-child)]:before:content-['•']"
							>
								{spec}
							</li>
						))}
					</ul>

					<Features />
					<Pricing />
				</main>

				<LandingFooter />
			</div>
		</MotionConfig>
	);
}
