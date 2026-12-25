import type { ReactNode } from "react";
import {
	TIMELINE_GUTTER,
	TIMELINE_LABEL_WIDTH,
} from "../constants/timeline";

interface TimelineRowProps {
	label: string;
	className: string;
	controls: ReactNode;
	children: ReactNode;
}

export function TimelineRow({
	label,
	className,
	controls,
	children,
}: TimelineRowProps) {
	return (
		<div className={`flex border-t border-white/[0.06] ${className}`}>
			<div
				className="sticky left-0 z-30 flex shrink-0 items-center justify-between bg-[#131317] px-3 text-[11px] font-semibold tracking-wide text-white/50"
				style={{ width: TIMELINE_LABEL_WIDTH }}
			>
				{label}
				<div className="flex">{controls}</div>
			</div>
			<div className="relative flex-1" style={{ marginLeft: TIMELINE_GUTTER }}>
				{children}
			</div>
		</div>
	);
}
