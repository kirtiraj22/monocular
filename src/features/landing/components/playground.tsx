"use client";

import { useEffect, useState } from "react";
import { useSpring } from "framer-motion";
import { cx } from "../../../lib/cx";
import { backdrops, type Backdrop } from "../content";
import { DemoFrame } from "./demo-frame";
import { ButtonLink, Highlight, Reveal } from "./ui";

const toggle =
	"rounded-full border-0 px-4 py-2 text-sm font-semibold shadow-none transition-colors outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink";

export function Playground() {
	const [backdrop, setBackdrop] = useState<Backdrop>("Violet");
	const [windowBar, setWindowBar] = useState(true);
	const [zoomed, setZoomed] = useState(false);
	const scale = useSpring(1, { stiffness: 140, damping: 22 });

	useEffect(() => {
		scale.set(zoomed ? 2 : 1);
	}, [zoomed, scale]);

	return (
		<section id="playground" className="bg-cream py-24 text-ink sm:py-32">
			<div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-[1fr_1.15fr]">
				<Reveal>
					<Highlight className="-rotate-2">
						Try it right here
					</Highlight>
					<h2 className="mt-4 font-display text-[clamp(2.6rem,6vw,5.5rem)] font-black leading-[0.92] tracking-[-0.03em]">
						Tap a backdrop. Watch it grow up.
					</h2>
					<p className="mb-8 mt-5 max-w-md text-lg text-ink/75">
						Six backdrops, a soft shadow, rounded corners, an
						optional window bar and eased zooms. These are the same
						controls you get in the editor.
					</p>
					<ButtonLink tone="ink" href="/editor">
						Open the editor
					</ButtonLink>
				</Reveal>
				<Reveal delay={0.1}>
					<div className="-rotate-1 rounded-[2rem] bg-white p-3 shadow-card">
						<DemoFrame
							backdrop={backdrop}
							windowBar={windowBar}
							scale={scale}
							className="aspect-video w-full"
						/>
						<div className="flex flex-wrap items-center gap-3 px-2 pb-2 pt-4">
							<div
								role="group"
								aria-label="Backdrop"
								className="flex gap-2"
							>
								{backdrops.map(({ name, swatch }) => (
									<button
										key={name}
										type="button"
										aria-label={name}
										aria-pressed={backdrop === name}
										onClick={() => setBackdrop(name)}
										className={cx(
											"size-9 rounded-xl border-0 p-0 shadow-none outline-offset-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ink",
											swatch,
											backdrop === name &&
												"outline-2 outline-ink",
										)}
									/>
								))}
							</div>
							<button
								type="button"
								aria-pressed={windowBar}
								onClick={() => setWindowBar(!windowBar)}
								className={cx(
									toggle,
									windowBar
										? "bg-ink text-cream"
										: "bg-neutral-100 text-ink hover:bg-neutral-200",
								)}
							>
								Window bar
							</button>
							<button
								type="button"
								aria-pressed={zoomed}
								onClick={() => setZoomed(!zoomed)}
								className={cx(
									toggle,
									zoomed
										? "bg-leaf text-white"
										: "bg-neutral-100 text-ink hover:bg-neutral-200",
								)}
							>
								Zoom 2×
							</button>
						</div>
					</div>
				</Reveal>
			</div>
		</section>
	);
}
