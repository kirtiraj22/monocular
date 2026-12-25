export type Aspect = "16:9" | "1:1" | "9:16" | "4:3";

export interface Zoom {
	id: number;
	start: number;
	end: number;
	scale: number;
	x: number;
	y: number;
}

export interface Look {
	background: string;
	padding: number;
	radius: number;
	shadow: boolean;
	frame: boolean;
}

export interface Source {
	width: number;
	height: number;
	draw: (
		ctx: Ctx,
		x: number,
		y: number,
		width: number,
		height: number,
	) => void;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const backgrounds: Record<string, [string, string]> = {
	Violet: ["#6366f1", "#a855f7"],
	Sunset: ["#fb923c", "#db2777"],
	Ocean: ["#06b6d4", "#1d4ed8"],
	Mint: ["#34d399", "#0ea5e9"],
	Midnight: ["#0f172a", "#475569"],
	Paper: ["#f5f5f4", "#d6d3d1"],
};

export const outputSize = (
	aspect: Aspect,
	shortSide: 1080 | 720,
): [number, number] => {
	const long = shortSide === 1080 ? 1920 : 1280;
	return aspect === "16:9"
		? [long, shortSide]
		: aspect === "4:3"
			? [(shortSide * 4) / 3, shortSide]
		: aspect === "1:1"
			? [shortSide, shortSide]
			: [shortSide, long];
};

const ease = (t: number) => t * t * (3 - 2 * t);

export function zoomAt(time: number, zooms: Zoom[]) {
	let scale = 1;
	let fx = 0.5;
	let fy = 0.5;
	for (const zoom of zooms) {
		const ramp = Math.max(0.01, Math.min(0.6, (zoom.end - zoom.start) / 2));
		const amount = ease(
			Math.min(
				1,
				Math.max(
					0,
					Math.min(
						(time - zoom.start) / ramp,
						(zoom.end - time) / ramp,
					),
				),
			),
		);
		if (amount > 0 && 1 + (zoom.scale - 1) * amount > scale) {
			scale = 1 + (zoom.scale - 1) * amount;
			fx = 0.5 + (zoom.x - 0.5) * amount;
			fy = 0.5 + (zoom.y - 0.5) * amount;
		}
	}
	return { scale, fx, fy };
}

export function layout(
	width: number,
	height: number,
	source: { width: number; height: number },
	look: Look,
) {
	const short = Math.min(width, height);
	const pad = look.padding * short;
	const bar = look.frame ? 0.04 * short : 0;
	const fit = Math.min(
		(width - 2 * pad) / source.width,
		(height - 2 * pad - bar) / source.height,
	);
	const w = source.width * fit;
	const h = source.height * fit;
	return {
		x: (width - w) / 2,
		y: (height - h - bar) / 2 + bar,
		w,
		h,
		bar,
		radius: look.radius * short,
	};
}

export function drawScene(
	ctx: Ctx,
	width: number,
	height: number,
	source: Source,
	time: number,
	look: Look,
	zooms: Zoom[],
) {
	// "#rrggbb" is a custom solid colour; anything else is a preset name.
	const [from, to] = look.background.startsWith("#")
		? [look.background, look.background]
		: (backgrounds[look.background] ?? backgrounds.Violet!);
	const gradient = ctx.createLinearGradient(0, 0, width, height);
	gradient.addColorStop(0, from);
	gradient.addColorStop(1, to);
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, width, height);
	const box = layout(width, height, source, look);
	const top = box.y - box.bar;
	const short = Math.min(width, height);
	if (look.shadow) {
		ctx.save();
		ctx.shadowColor = "rgba(0,0,0,0.45)";
		ctx.shadowBlur = short * 0.05;
		ctx.shadowOffsetY = short * 0.02;
		ctx.fillStyle = "#000";
		ctx.beginPath();
		ctx.roundRect(box.x, top, box.w, box.h + box.bar, box.radius);
		ctx.fill();
		ctx.restore();
	}
	ctx.save();
	ctx.beginPath();
	ctx.roundRect(box.x, top, box.w, box.h + box.bar, box.radius);
	ctx.clip();
	if (box.bar) {
		ctx.fillStyle = "#e5e7eb";
		ctx.fillRect(box.x, top, box.w, box.bar);
		["#ef4444", "#f59e0b", "#22c55e"].forEach((color, index) => {
			ctx.fillStyle = color;
			ctx.beginPath();
			ctx.arc(
				box.x + box.bar * (0.8 + index * 0.7),
				top + box.bar / 2,
				box.bar * 0.2,
				0,
				Math.PI * 2,
			);
			ctx.fill();
		});
	}
	ctx.beginPath();
	ctx.rect(box.x, box.y, box.w, box.h);
	ctx.clip();
	const { scale, fx, fy } = zoomAt(time, zooms);
	const dw = box.w * scale;
	const dh = box.h * scale;
	const dx = Math.min(
		box.x,
		Math.max(box.x + box.w - dw, box.x + box.w / 2 - fx * dw),
	);
	const dy = Math.min(
		box.y,
		Math.max(box.y + box.h - dh, box.y + box.h / 2 - fy * dh),
	);
	source.draw(ctx, dx, dy, dw, dh);
	ctx.restore();
}