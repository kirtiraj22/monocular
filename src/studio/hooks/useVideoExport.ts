"use client";

import { useEffect, useRef, useState } from "react";
import type {
	Aspect,
	ExportRequest,
	ExportWorkerMessage,
	Exported,
	Look,
	Tracks,
	TrimRange,
	Zoom,
} from "../types";

interface UseVideoExportOptions {
	file?: File;
	name: string;
	aspect: Aspect;
	height: 1080 | 720;
	look: Look;
	zooms: Zoom[];
	trim: TrimRange;
	tracks: Tracks;
	setMessage: (message: string | undefined) => void;
}

export function useVideoExport({
	file,
	name,
	aspect,
	height,
	look,
	zooms,
	trim,
	tracks,
	setMessage,
}: UseVideoExportOptions) {
	const [exporting, setExporting] = useState(false);
	const [progress, setProgress] = useState(0);
	const [result, setResult] = useState<Exported>();
	const worker = useRef<Worker>(null);

	useEffect(() => () => worker.current?.terminate(), []);

	function exportVideo() {
		if (!file) return;
		worker.current?.terminate();
		setExporting(true);
		setProgress(0);
		setResult(undefined);
		setMessage(undefined);
		const next = new Worker(
			new URL("../export.worker.ts", import.meta.url),
			{ type: "module" },
		);
		const finish = (error?: string) => {
			next.terminate();
			setExporting(false);
			if (error) setMessage(error);
		};
		next.onmessage = ({ data }: MessageEvent<ExportWorkerMessage>) => {
			if (data.type === "progress") setProgress(data.value);
			else if (data.type === "done") {
				finish();
				setResult({
					url: URL.createObjectURL(data.blob),
					name: `${name.replace(/\.[^.]+$/, "") || "recording"}-demo.${data.container}`,
					note: data.note,
				});
			} else finish(data.message);
		};
		next.onerror = () =>
			finish(
				"The export worker crashed. The recording may be too large for this browser.",
			);
		const request: ExportRequest = {
			file,
			aspect,
			height,
			look,
			zooms: tracks.zoomHidden ? [] : zooms,
			trim,
		};
		next.postMessage(request);
		worker.current = next;
	}

	function cancelExport() {
		worker.current?.terminate();
		setExporting(false);
	}

	return {
		exporting,
		progress,
		result,
		setResult,
		exportVideo,
		cancelExport,
	};
}
