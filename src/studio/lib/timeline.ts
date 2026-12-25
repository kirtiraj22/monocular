import type { PointerEvent } from "react";

export function drag(event: PointerEvent, move: (dx: number) => void) {
	event.preventDefault();
	event.stopPropagation();
	const origin = event.clientX;
	const onMove = (next: globalThis.PointerEvent) =>
		move(next.clientX - origin);
	const onUp = () => {
		window.removeEventListener("pointermove", onMove);
		window.removeEventListener("pointerup", onUp);
		window.removeEventListener("pointercancel", onUp);
	};
	window.addEventListener("pointermove", onMove);
	window.addEventListener("pointerup", onUp);
	window.addEventListener("pointercancel", onUp);
}

export const timelineStep = (pps: number) =>
	pps >= 80 ? 1 : pps >= 30 ? 2 : pps >= 15 ? 5 : 10;
