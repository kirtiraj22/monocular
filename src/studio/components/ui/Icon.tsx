const paths = {
	play: "M7 4l13 8-13 8z",
	pause: "M7 5h3v14H7zM14 5h3v14h-3z",
	back: "M11 6l-8 6 8 6zM21 6l-8 6 8 6z",
	forward: "M13 6l8 6-8 6zM3 6l8 6-8 6z",
	plus: "M12 5v14M5 12h14",
	edit: "M4 20l4-1L19 8l-3-3L5 16z",
	upload: "M12 15V4m-4 4l4-4 4 4M5 14v6h14v-6",
	zoomIn: "M11 4a7 7 0 100 14 7 7 0 000-14zm5 12l4 4M8 11h6m-3-3v6",
	zoomOut: "M11 4a7 7 0 100 14 7 7 0 000-14zm5 12l4 4M8 11h6",
	fit: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
	lock: "M6 11h12v9H6zm2 0V8a4 4 0 018 0v3",
	unlock: "M6 11h12v9H6zm2 0V8a4 4 0 017.5-2",
	eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 100 6 3 3 0 000-6z",
	eyeOff: "M3 3l18 18M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z",
	sound: "M4 9h4l5-4v14l-5-4H4zm12 0a4 4 0 010 6",
	muted: "M4 9h4l5-4v14l-5-4H4zm12 1l5 5m0-5l-5 5",
};

export type IconName = keyof typeof paths;

interface IconProps {
	name: IconName;
	className?: string;
}

export function Icon({ name, className = "size-4" }: IconProps) {
	const solid = ["play", "pause", "back", "forward"].includes(name);
	return (
		<svg
			viewBox="0 0 24 24"
			className={className}
			fill={solid ? "currentColor" : "none"}
			stroke={solid ? "none" : "currentColor"}
			strokeWidth={1.8}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden
		>
			<path d={paths[name]} />
		</svg>
	);
}
