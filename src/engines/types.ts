export type Container = "mp4" | "webm" | "wav";

export interface MediaInfo {
	duration: number;
	video?: { codec: string | null; width: number; height: number };
	audio?: { codec: string | null; sampleRate: number; channels: number };
}

export interface ConvertRequest {
	source: Blob;
	container: Container;
	trim?: { start: number; end: number };
	video?: {
		discard?: boolean;
		width?: number;
		height?: number;
		bitrate?: number;
	};
	audio?: { discard?: boolean; bitrate?: number };
}

export interface TaskControls {
	signal?: AbortSignal;
	progress?: (fraction: number) => void;
}

export interface FrameRequest {
	source: Blob;
	timestamps: readonly number[];
	type: "image/png" | "image/jpeg" | "image/webp";
	width?: number;
}

export interface Frame {
	time: number;
	blob: Blob;
}

export interface FrameRate {
	fps: number;
	variable: boolean;
	minFps: number;
	maxFps: number;
	sampledFrames: number;
}

export interface EditRequest {
	source: Blob;
	container: "mp4" | "webm";
	crop?: { left: number; top: number; width: number; height: number };
	speed?: number;
}

export interface GifRequest {
	source: Blob;
	timestamps: readonly number[];
	fps: number;
	width: number;
	height: number;
}

export interface AudioRequest {
	source: Blob;
	format: "mp3" | "wav" | "m4a" | "ogg" | "flac";
	bitrate: number;
}

export interface MediaEngine {
	convertAudio(request: AudioRequest, controls?: TaskControls): Promise<Blob>;
	edit(request: EditRequest, controls?: TaskControls): Promise<Blob>;
	renderGif(request: GifRequest, controls?: TaskControls): Promise<Blob>;
	extractFrames(
		request: FrameRequest,
		controls?: TaskControls,
	): Promise<Frame[]>;
	frameRate(source: Blob, controls?: TaskControls): Promise<FrameRate>;
	probe(source: Blob, controls?: TaskControls): Promise<MediaInfo>;
	convert(request: ConvertRequest, controls?: TaskControls): Promise<Blob>;
}

export interface MediaProvider extends Pick<MediaEngine, "probe" | "convert"> {
	id: string;
	canProbe(source: Blob): Promise<boolean>;
	findProblem(request: ConvertRequest): Promise<string | undefined>;
}
