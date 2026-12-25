import type { Aspect, Look, Tracks } from "../types";

export const ASPECTS: Aspect[] = ["16:9", "9:16", "1:1", "4:3"];

export const DEFAULT_LOOK: Look = {
	background: "Violet",
	padding: 0.08,
	radius: 0.02,
	shadow: true,
	frame: false,
};

export const DEFAULT_ASPECT: Aspect = "16:9";

export const DEFAULT_HEIGHT: 1080 | 720 = 1080;

export const DEFAULT_PPS = 60;

export const DEFAULT_RATE = 1;

export const DEFAULT_VIEW = 1;

export const DEFAULT_TRACKS: Tracks = {
	videoLocked: false,
	videoHidden: false,
	muted: false,
	zoomLocked: false,
	zoomHidden: false,
};

export const LAYOUT_CONTROLS = [
	["Padding", "padding", 0.2, 0.005],
	["Corner radius", "radius", 0.05, 0.002],
] as const;

export const CUSTOM_COLOR_FALLBACK = "#6366f1";
