"use client";

import { cx } from "../../../lib/cx";
import { limits } from "../content";
import { Highlight, Reveal } from "./ui";

const node =
	"rounded-2xl border border-cream/30 px-5 py-4 text-center font-semibold";

export function Privacy() {
	return (
		<section
			id="private"
			className="rounded-t-[3rem] bg-ink py-24 text-cream sm:py-32"
		>
			<div className="mx-auto max-w-6xl px-5">
				<Reveal>
					<Highlight className="-rotate-2">
						No server in the loop
					</Highlight>
					<h2 className="mt-4 max-w-3xl font-display text-[clamp(2.6rem,6vw,5.5rem)] font-black leading-[0.92] tracking-[-0.03em]">
						Your footage never leaves the tab.
					</h2>
				</Reveal>
				<Reveal
					delay={0.1}
					className="my-12 grid items-center gap-3 md:grid-cols-[1fr_auto_1.3fr_auto_1fr]"
				>
					<div className={node}>Your recording</div>
					<span
						aria-hidden
						className="text-center text-2xl text-cream/60 max-md:rotate-90"
					>
						→
					</span>
					<div className={cx(node, "border-leaf bg-leaf text-white")}>
						This tab, in a background worker
					</div>
					<span
						aria-hidden
						className="text-center text-2xl text-cream/60 max-md:rotate-90"
					>
						→
					</span>
					<div className={node}>Your download</div>
					<div
						className={cx(
							node,
							"border-dashed text-cream/50 md:col-start-3",
						)}
					>
						A server: not involved
					</div>
				</Reveal>
				<Reveal delay={0.15} className="grid gap-10 md:grid-cols-2">
					<div>
						<h3 className="font-display text-3xl font-black text-sun">
							How it works
						</h3>
						<p className="mt-3 max-w-md text-lg text-cream/75">
							Decoding, drawing and encoding run on WebCodecs in
							your browser, powered by Mediabunny. The editor is a
							static site with no backend and no account.
						</p>
					</div>
					<div>
						<h3 className="font-display text-3xl font-black text-sun">
							Honest limits
						</h3>
						<ul className="mt-3">
							{limits.map((item) => (
								<li
									key={item}
									className="border-t border-cream/20 py-3 text-cream/75"
								>
									{item}
								</li>
							))}
						</ul>
					</div>
				</Reveal>
			</div>
		</section>
	);
}
