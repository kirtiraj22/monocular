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

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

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

export interface TrimRange {
	start: number;
	end: number;
}

export interface Tracks {
	videoLocked: boolean;
	videoHidden: boolean;
	muted: boolean;
	zoomLocked: boolean;
	zoomHidden: boolean;
}

export interface Exported {
	url: string;
	name: string;
	note?: string;
}

export interface ExportRequest {
	file: File;
	aspect: Aspect;
	height: 1080 | 720;
	look: Look;
	zooms: Zoom[];
	trim: TrimRange;
}

export type ExportWorkerMessage =
	| { type: "progress"; value: number }
	| {
			type: "done";
			blob: Blob;
			container: "mp4" | "webm";
			note?: string;
	  }
	| { type: "error"; message: string };
