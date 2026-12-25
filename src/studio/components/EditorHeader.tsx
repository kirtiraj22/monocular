"use client";

import { PILL_CLASS, PRIMARY_CLASS, focus } from "../constants/styles";
import { EditorLogo } from "./EditorLogo";
import { Icon } from "./ui";

interface EditorHeaderProps {
	name: string;
	height: 1080 | 720;
	exporting: boolean;
	progress: number;
	canExport: boolean;
	onNameChange: (value: string) => void;
	onNameBlur: () => void;
	onHeightChange: (height: 1080 | 720) => void;
	onNew: () => void;
	onCancelExport: () => void;
	onExport: () => void;
}

export function EditorHeader({
	name,
	height,
	exporting,
	progress,
	canExport,
	onNameChange,
	onNameBlur,
	onHeightChange,
	onNew,
	onCancelExport,
	onExport,
}: EditorHeaderProps) {
	return (
		<header className="flex h-12 shrink-0 items-center justify-between gap-3 px-2">
			<EditorLogo />
			<div className="hidden min-w-0 items-center gap-2 rounded-full border border-white/10 bg-[#131317] px-4 py-1.5 lg:flex">
				<span className="text-white/50">Projects /</span>
				<input
					aria-label="File name"
					value={name}
					size={Math.min(32, Math.max(8, name.length))}
					onChange={(e) => onNameChange(e.target.value)}
					onBlur={onNameBlur}
					onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
					className={`min-w-0 rounded bg-transparent ${focus}`}
				/>
				<Icon name="edit" className="size-3.5 shrink-0 text-white/50" />
				<span className="ml-2 flex items-center gap-1.5 text-xs text-white/50">
					<i className="size-1.5 rounded-full bg-emerald-400" /> Saved
				</span>
			</div>
			<div className="flex items-center gap-2">
				<select
					aria-label="Quality"
					value={height}
					onChange={(e) =>
						onHeightChange(Number(e.target.value) as 1080 | 720)
					}
					className={PILL_CLASS}
				>
					<option value={1080}>1080p</option>
					<option value={720}>720p</option>
				</select>
				<button type="button" className={PILL_CLASS} onClick={onNew}>
					<Icon name="plus" /> New
				</button>
				{exporting ? (
					<>
						<progress
							value={progress}
							className="h-1.5 w-24 accent-violet-500"
						/>
						<button
							type="button"
							className={PILL_CLASS}
							onClick={onCancelExport}
						>
							Cancel
						</button>
					</>
				) : (
					<button
						type="button"
						className={PRIMARY_CLASS}
						onClick={onExport}
						disabled={!canExport}
					>
						<Icon name="upload" /> Export
					</button>
				)}
			</div>
		</header>
	);
}
