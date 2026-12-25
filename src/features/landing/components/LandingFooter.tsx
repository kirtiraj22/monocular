import Link from "next/link";
import { footerLinks } from "../constants/content";
import { focus } from "../constants/styles";

export function LandingFooter() {
	return (
		<footer className="mt-20 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/[0.06] px-4 pb-20 pt-8 text-xs text-zinc-500">
			<span>Monocular</span>
			<span>Built for creators</span>
			{footerLinks.map((link) => (
				<Link
					key={link.label}
					href={link.href}
					className={`no-underline hover:text-white ${focus}`}
				>
					{link.label}
				</Link>
			))}
		</footer>
	);
}
