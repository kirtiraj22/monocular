"use client";

import { motion, type MotionValue } from "framer-motion";
import { cx } from "../../../lib/cx";
import { gradientOf, type Backdrop } from "../content";

interface DemoFrameProps {
	backdrop: Backdrop;
	scale?: number | MotionValue<number>;
	windowBar?: boolean;
	className?: string;
}

export function DemoFrame({
	backdrop,
	scale = 1,
	windowBar = false,
	className,
}: DemoFrameProps) {
	return (
		<div
			className={cx(
				"relative isolate overflow-hidden rounded-xl",
				gradientOf(backdrop),
				className,
			)}
		>
			<div className="absolute inset-[11%] overflow-hidden rounded-lg bg-white shadow-[0_18px_40px_-10px_rgb(0_0_0/0.45)]">
				<motion.div
					className="h-full w-full origin-[28%_34%]"
					style={{ scale }}
				>
					{windowBar && (
						<div className="flex h-[14%] items-center gap-1 bg-neutral-200 px-2">
							<i className="size-1.5 rounded-full bg-red-400" />
							<i className="size-1.5 rounded-full bg-amber-400" />
							<i className="size-1.5 rounded-full bg-green-500" />
						</div>
					)}
					<div className="space-y-[6%] p-[8%]">
						<div className="h-[0.45rem] w-2/5 rounded-full bg-indigo-200" />
						<div className="h-[0.45rem] w-full rounded-full bg-neutral-200" />
						<div className="h-[0.45rem] w-4/5 rounded-full bg-neutral-200" />
						<div className="h-[0.45rem] w-3/5 rounded-full bg-neutral-200" />
					</div>
				</motion.div>
			</div>
		</div>
	);
}
