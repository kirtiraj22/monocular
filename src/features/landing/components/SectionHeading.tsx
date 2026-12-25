"use client";

import type { ReactNode } from "react";
import { serif } from "../constants/styles";

interface SectionHeadingProps {
	children: ReactNode;
	accent: string;
	sub: string;
}

export function SectionHeading({
	children,
	accent,
	sub,
}: SectionHeadingProps) {
	return (
		<div className="text-center">
			<h2 className={`text-4xl md:text-5xl ${serif}`}>
				{children} <span className="italic font-normal">{accent}</span>
			</h2>
			<p className="mt-3 text-sm text-zinc-400 md:text-base">{sub}</p>
		</div>
	);
}
