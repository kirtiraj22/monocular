export const clock = (seconds: number) =>
	`${String(Math.floor(seconds / 60)).padStart(2, "0")}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;

export const round = (value: number) => Math.round(value * 10) / 10;

export const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));

export const stamp = (s: number) =>
	`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
