import type { ToolDefinition } from "../core/types";
import { audioConverter, audioToMp3, videoToMp3 } from "./audio";
import { aspectRatio } from "./creator/aspect-ratio/definition";
import { bitrate } from "./creator/bitrate/definition";
import { exportPresets } from "./creator/export-presets/definition";
import { fileSize } from "./creator/file-size/definition";
import { cropper, gifConverter, speedChanger } from "./effects";
import { fpsChecker, frameExtractor, thumbnail } from "./frames";
import {
	audioTrimmer,
	metadata,
	videoCompressor,
	videoResizer,
	videoTrimmer,
} from "./media";
import { vertical } from "./vertical";
import { srtToVtt, subtitleParser, vttToSrt } from "./subtitle/converters";
import { synchronizer, timingEditor } from "./subtitle/timing";

export const definitions: readonly ToolDefinition[] = [
	videoTrimmer,
	videoCompressor,
	videoResizer,
	metadata,
	thumbnail,
	frameExtractor,
	cropper,
	speedChanger,
	gifConverter,
	vertical,
	videoToMp3,
	audioToMp3,
	audioConverter,
	audioTrimmer,
	subtitleParser,
	srtToVtt,
	vttToSrt,
	timingEditor,
	synchronizer,
	aspectRatio,
	bitrate,
	fileSize,
	exportPresets,
	fpsChecker,
];
