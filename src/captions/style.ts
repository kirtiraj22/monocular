export interface CaptionStyle {
	id: string;
	label: string;
	color: string;
	stroke: string | null;
	box: string | null;
	size: number;
	weight: number;
	position: "bottom" | "middle";
}

export const presets: CaptionStyle[] = [
	{
		id: "classic",
		label: "Classic",
		color: "#ffffff",
		stroke: "#000000",
		box: null,
		size: 0.05,
		weight: 600,
		position: "bottom",
	},
	{
		id: "boxed",
		label: "Boxed",
		color: "#ffffff",
		stroke: null,
		box: "rgba(0,0,0,0.65)",
		size: 0.045,
		weight: 600,
		position: "bottom",
	},
	{
		id: "pop",
		label: "Yellow pop",
		color: "#ffe600",
		stroke: "#000000",
		box: null,
		size: 0.07,
		weight: 800,
		position: "middle",
	},
];

export const plain = (text: string) => text.replace(/<[^>]+>/g, "");

export function drawCaption(
	ctx: OffscreenCanvasRenderingContext2D,
	text: string,
	width: number,
	height: number,
	style: CaptionStyle,
) {
	const size = style.size * height;
	ctx.font = `${style.weight} ${size}px system-ui, sans-serif`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.lineJoin = "round";
	const lines: string[] = [];
	for (const paragraph of plain(text).split("\n")) {
		let line = "";
		for (const word of paragraph.split(/\s+/).filter(Boolean)) {
			const attempt = line ? `${line} ${word}` : word;
			if (line && ctx.measureText(attempt).width > width * 0.88) {
				lines.push(line);
				line = word;
			} else line = attempt;
		}
		lines.push(line);
	}
	const step = size * 1.3;
	const bottom =
		style.position === "bottom"
			? height * 0.92
			: height * 0.5 + (lines.length * step) / 2;
	lines.forEach((line, index) => {
		const y = bottom - (lines.length - index - 0.5) * step;
		if (style.box) {
			const boxWidth = ctx.measureText(line).width + size * 0.8;
			ctx.fillStyle = style.box;
			ctx.fillRect(
				width / 2 - boxWidth / 2,
				y - step / 2,
				boxWidth,
				step,
			);
		}
		if (style.stroke) {
			ctx.lineWidth = size * 0.18;
			ctx.strokeStyle = style.stroke;
			ctx.strokeText(line, width / 2, y);
		}
		ctx.fillStyle = style.color;
		ctx.fillText(line, width / 2, y);
	});
}
