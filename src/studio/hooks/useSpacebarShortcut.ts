"use client";

import { useEffect } from "react";

export function useSpacebarShortcut(toggle: () => void) {
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (
				event.code === "Space" &&
				!(
					event.target instanceof HTMLInputElement ||
					event.target instanceof HTMLSelectElement
				)
			) {
				event.preventDefault();
				toggle();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});
}
