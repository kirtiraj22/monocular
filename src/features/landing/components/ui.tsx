"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cx } from "../../../lib/cx";

const tones = { light: "bg-white text-ink", ink: "bg-ink text-cream" };

interface ButtonLinkProps {
	href: string;
	tone?: keyof typeof tones;
	size?: "sm" | "lg";
	children: ReactNode;
}

export function ButtonLink({
	href,
	tone = "light",
	size = "sm",
	children,
}: ButtonLinkProps) {
	return (
		<motion.a
			href={href}
			whileHover={{ y: -3 }}
			whileTap={{ scale: 0.97 }}
			className={cx(
				"inline-flex items-center gap-3 rounded-full font-semibold no-underline shadow-pill outline-offset-4 focus-visible:outline-2 focus-visible:outline-sun",
				tones[tone],
				size === "lg"
					? "py-3 pl-8 pr-3 text-lg"
					: "py-2 pl-5 pr-2 text-sm",
			)}
		>
			{children}
			<span
				aria-hidden
				className={cx(
					"grid place-items-center rounded-full bg-sun text-ink",
					size === "lg" ? "size-11 text-xl" : "size-7",
				)}
			>
				↗
			</span>
		</motion.a>
	);
}

export function Highlight({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<span
			className={cx(
				"inline-block rounded-lg bg-sun px-3 py-1 text-sm font-bold text-ink shadow-[0_2px_0_rgb(14_27_19/0.3)] sm:text-base",
				className,
			)}
		>
			{children}
		</span>
	);
}

export function Reveal({
	children,
	delay = 0,
	className,
}: {
	children: ReactNode;
	delay?: number;
	className?: string;
}) {
	return (
		<motion.div
			className={className}
			initial={{ opacity: 0, y: 32 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, margin: "-80px" }}
			transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
		>
			{children}
		</motion.div>
	);
}
