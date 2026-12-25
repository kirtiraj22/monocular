"use client";

import {
	CARD_CLASS,
	PRIMARY_CLASS,
	SHELL_CLASS,
} from "../constants/styles";
import { EditorLogo } from "./EditorLogo";

interface EditorEmptyStateProps {
	recording: boolean;
	message?: string;
	onOpen: (file?: File) => void;
	onToggleRecording: () => void;
}

export function EditorEmptyState({
	recording,
	message,
	onOpen,
	onToggleRecording,
}: EditorEmptyStateProps) {
	return (
		<div className={`grid h-screen place-items-center p-3 ${SHELL_CLASS}`}>
			<div className="flex flex-col items-center gap-4">
				<EditorLogo />
				<label
					className={`grid max-w-[90vw] cursor-pointer place-items-center gap-2 border-dashed px-16 py-14 text-center transition hover:bg-[#1A1A20] focus-within:ring-2 focus-within:ring-violet-400 ${CARD_CLASS}`}
					onDragOver={(e) => e.preventDefault()}
					onDrop={(e) => {
						e.preventDefault();
						onOpen(e.dataTransfer.files[0]);
					}}
				>
					<strong className="text-2xl tracking-tight">
						Drop a screen recording
					</strong>
					<span className="text-white/50">
						MP4, MOV or WebM. It never leaves your device.
					</span>
					<input
						type="file"
						accept="video/*"
						className="sr-only"
						onChange={(e) => onOpen(e.target.files?.[0])}
					/>
				</label>
				<button
					type="button"
					className={PRIMARY_CLASS}
					onClick={onToggleRecording}
				>
					{recording ? "Stop recording" : "Or record your screen"}
				</button>
				{message && (
					<p role="alert" className="text-red-400">
						{message}
					</p>
				)}
			</div>
		</div>
	);
}
