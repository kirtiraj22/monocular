"use client";

import "@fontsource-variable/fraunces";
import { MotionConfig } from "framer-motion";
import { Finale } from "./finale";
import { Hero } from "./hero";
import { Playground } from "./playground";
import { Privacy } from "./privacy";
import { ScrollDemo } from "./scroll-demo";
import { Shapes } from "./shapes";

export function LandingPage() {
	return (
		<MotionConfig reducedMotion="user">
			<main className="overflow-x-clip font-sans">
				<Hero />
				<Playground />
				<ScrollDemo />
				<Shapes />
				<Privacy />
				<Finale />
			</main>
		</MotionConfig>
	);
}
