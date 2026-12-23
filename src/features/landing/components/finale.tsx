"use client";

import { entries } from "../../../app/catalog";
import { toolSlugs } from "../content";
import { ButtonLink, Reveal } from "./ui";

export function Finale() {
	return (
		<section className="relative isolate overflow-hidden bg-ink text-white">
			<img
				src="/hero.jpg"
				alt=""
				aria-hidden
				className="absolute inset-0 -z-20 size-full object-cover object-bottom"
			/>
			<div className="absolute inset-0 -z-10 bg-ink/50" />
			<div className="mx-auto flex max-w-6xl flex-col items-center px-5 pb-10 pt-28 text-center sm:pt-40">
				<Reveal>
					<h2 className="font-display text-[clamp(3rem,9vw,8rem)] font-black leading-[0.88] tracking-[-0.035em] drop-shadow-[0_6px_24px_rgb(14_27_19/0.5)]">
						Record it badly.
						<br />
						Post it beautifully.
					</h2>
					<p className="mx-auto mb-9 mt-6 max-w-lg text-lg font-medium drop-shadow-[0_2px_10px_rgb(14_27_19/0.7)]">
						Drop a capture or record your screen. The rest is a few
						drags and one export.
					</p>
					<ButtonLink href="/editor" size="lg">
						Open the editor
					</ButtonLink>
				</Reveal>
				<Reveal delay={0.1} className="mt-24 w-full">
					<p className="mb-4 font-semibold">Also on the bench</p>
					<ul className="flex flex-wrap justify-center gap-2">
						{toolSlugs.map((slug) => (
							<li key={slug}>
								<a
									href={`/tools/${slug}`}
									className="inline-block rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-ink no-underline transition-colors hover:bg-sun"
								>
									{
										entries.find(
											(entry) => entry.slug === slug,
										)!.title
									}
								</a>
							</li>
						))}
						<li>
							<a
								href="/tools"
								className="inline-block rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream no-underline transition-colors hover:bg-leaf"
							>
								All {entries.length} tools
							</a>
						</li>
					</ul>
				</Reveal>
				<footer className="mt-16 text-sm font-medium text-white/85">
					Monocular is free and open source. It runs in your browser
					and works best in Chrome or Edge on a desktop.
				</footer>
			</div>
		</section>
	);
}
