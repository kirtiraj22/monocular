import "../site.css";
import Link from "next/link";
import { NAME } from "../catalog";
import { Mark } from "./Mark";

export function SiteHeader() {
	return (
		<header className="nv">
			<span className="nv-pill nv-status">
				<i />
				Free. Nothing is uploaded.
			</span>
			<nav className="nv-pill nv-menu" aria-label="Main">
				<Link className="nv-brand" href="/">
					<Mark />
					{NAME}
				</Link>
				<Link href="/editor">Editor</Link>
				<Link href="/#anatomy">Features</Link>
				<Link href="/#private">Privacy</Link>
				<Link href="/tools">Tools</Link>
			</nav>
			<Link className="nv-pill nv-open" href="/editor">
				Open editor
			</Link>
		</header>
	);
}

export function SiteFooter() {
	return (
		<footer className="foot">
			{NAME} runs in your browser. Your files are never uploaded. Best in
			Chrome or Edge on a desktop.
		</footer>
	);
}
