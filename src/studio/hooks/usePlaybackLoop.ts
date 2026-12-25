"use client";

import {
	useEffect,
	type Dispatch,
	type RefObject,
	type SetStateAction,
} from "react";
import { drawScene } from "../lib/scene";
import type { Aspect, Look, Tracks, TrimRange, Zoom } from "../types";

interface UsePlaybackLoopOptions {
	video: RefObject<HTMLVideoElement | null>;
	canvas: RefObject<HTMLCanvasElement | null>;
	duration: number;
	look: Look;
	zooms: Zoom[];
	trim: TrimRange;
	aspect: Aspect;
	tracks: Tracks;
	setTime: Dispatch<SetStateAction<number>>;
}

export function usePlaybackLoop({
	video,
	canvas,
	duration,
	look,
	zooms,
	trim,
	aspect,
	tracks,
	setTime,
}: UsePlaybackLoopOptions) {
	useEffect(() => {
		if (!duration) return;
		let frame = 0;
		const tick = () => {
			const player = video.current;
			const element = canvas.current;
			if (player && element && player.videoWidth) {
				drawScene(
					element.getContext("2d")!,
					element.width,
					element.height,
					{
						width: player.videoWidth,
						height: player.videoHeight,
						draw: (ctx, x, y, w, h) => {
							if (!tracks.videoHidden) ctx.drawImage(player, x, y, w, h);
						},
					},
					player.currentTime,
					look,
					tracks.zoomHidden ? [] : zooms,
				);
				if (!player.paused && player.currentTime >= trim.end) {
					player.pause();
					player.currentTime = trim.start;
				}
				setTime((current) =>
					Math.abs(current - player.currentTime) > 0.03
						? player.currentTime
						: current,
				);
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [duration, look, zooms, trim, aspect, tracks, video, canvas, setTime]);
}
