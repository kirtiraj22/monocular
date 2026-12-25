"use client";

import { backgrounds } from "../constants/backgrounds";
import {
	ASPECTS,
	CUSTOM_COLOR_FALLBACK,
	LAYOUT_CONTROLS,
} from "../constants/editor";
import {
	CARD_CLASS,
	PILL_CLASS,
	RING_CLASS,
	WELL_CLASS,
	focus,
} from "../constants/styles";
import type { Aspect, Look, Zoom } from "../types";
import { Icon, Range, Switch } from "./ui";

interface EditorSidebarProps {
	look: Look;
	aspect: Aspect;
	height: 1080 | 720;
	activeZoom?: Zoom;
	duration: number;
	zoomLocked: boolean;
	onLookChange: (patch: Partial<Look>) => void;
	onAspectChange: (aspect: Aspect) => void;
	onAddZoom: () => void;
	onZoomChange: (id: number, patch: Partial<Zoom>) => void;
	onDeleteZoom: (id: number) => void;
}

export function EditorSidebar({
	look,
	aspect,
	height,
	activeZoom,
	duration,
	zoomLocked,
	onLookChange,
	onAspectChange,
	onAddZoom,
	onZoomChange,
	onDeleteZoom,
}: EditorSidebarProps) {
	const custom = look.background.startsWith("#");

	return (
		<aside
			className={`hidden w-[320px] shrink-0 space-y-3 overflow-y-auto p-3 md:block ${CARD_CLASS}`}
		>
			<h2 className="px-1 py-1 text-base font-semibold">Canvas &amp; Frame</h2>
			<section className={WELL_CLASS}>
				<h3 className="font-medium">Background</h3>
				<div className="flex justify-between">
					{Object.entries(backgrounds).map(([key, [a, b]]) => (
						<button
							type="button"
							key={key}
							aria-label={key}
							title={key}
							aria-pressed={look.background === key}
							style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}
							onClick={() => onLookChange({ background: key })}
							className={`size-8 rounded-lg border border-white/10 hover:scale-105 ${focus} ${look.background === key ? RING_CLASS : ""}`}
						/>
					))}
					<label
						title="Custom colour"
						style={{ backgroundColor: custom ? look.background : undefined }}
						className={`relative grid size-8 cursor-pointer place-items-center rounded-lg border border-dashed border-white/25 focus-within:ring-2 focus-within:ring-violet-400 ${custom ? RING_CLASS : ""}`}
					>
						<Icon name="plus" />
						<input
							type="color"
							aria-label="Custom colour"
							value={custom ? look.background : CUSTOM_COLOR_FALLBACK}
							onChange={(e) => onLookChange({ background: e.target.value })}
							className="absolute inset-0 cursor-pointer opacity-0"
						/>
					</label>
				</div>
			</section>
			<section className={WELL_CLASS}>
				<h3 className="font-medium">Layout</h3>
				{LAYOUT_CONTROLS.map(([label, key, max, step]) => (
					<div key={key} className="space-y-2">
						<div className="flex justify-between text-white/70">
							{label}
							<span className="rounded-md bg-white/[0.07] px-2 text-xs tabular-nums leading-5">
								{Math.round(look[key] * height)}px
							</span>
						</div>
						<Range
							label={label}
							value={look[key]}
							min={0}
							max={max}
							step={step}
							onChange={(v) => onLookChange({ [key]: v })}
						/>
					</div>
				))}
			</section>
			<section className={WELL_CLASS}>
				<h3 className="font-medium">Frame options</h3>
				<Switch
					label="Shadow"
					checked={look.shadow}
					onChange={(shadow) => onLookChange({ shadow })}
				/>
				<Switch
					label="Window bar"
					checked={look.frame}
					onChange={(frame) => onLookChange({ frame })}
				/>
				<div className="text-white/70">Aspect ratio</div>
				<div className="grid grid-cols-4 rounded-lg bg-black/30 p-1">
					{ASPECTS.map((a) => (
						<button
							type="button"
							key={a}
							aria-pressed={aspect === a}
							onClick={() => onAspectChange(a)}
							className={`rounded-md py-1 text-xs text-white/55 hover:text-white aria-pressed:bg-white/15 aria-pressed:text-white ${focus}`}
						>
							{a}
						</button>
					))}
				</div>
			</section>
			<section className={WELL_CLASS}>
				<div className="flex items-center justify-between">
					<h3 className="font-medium">Zoom &amp; Camera</h3>
					<button
						type="button"
						onClick={onAddZoom}
						disabled={!duration || zoomLocked}
						className={`${PILL_CLASS} !px-3 !py-1 text-xs disabled:opacity-40`}
					>
						<Icon name="plus" className="size-3.5" /> Add zoom
					</button>
				</div>
				{activeZoom ? (
					<fieldset
						disabled={zoomLocked}
						className="space-y-3 disabled:opacity-50"
					>
						<div className="grid grid-cols-2 gap-2">
							{(["start", "end"] as const).map((key) => (
								<label
									key={key}
									className="text-xs capitalize text-white/50"
								>
									{key} (s)
									<input
										type="number"
										step={0.1}
										aria-label={`Zoom ${key}`}
										value={activeZoom[key]}
										onChange={(e) =>
											onZoomChange(activeZoom.id, {
												[key]: Number(e.target.value),
											})
										}
										className={`mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-sm text-white ${focus}`}
									/>
								</label>
							))}
						</div>
						<div className="flex justify-between text-white/70">
							Strength{" "}
							<span className="tabular-nums">
								{activeZoom.scale.toFixed(1)}x
							</span>
						</div>
						<Range
							label="Zoom strength"
							value={activeZoom.scale}
							min={1.2}
							max={4}
							step={0.1}
							onChange={(scale) =>
								onZoomChange(activeZoom.id, { scale })
							}
						/>
						<p className="text-xs text-white/50">
							Click the preview to choose where it zooms.
						</p>
						<button
							type="button"
							className={`text-xs text-red-400 hover:text-red-300 ${focus}`}
							onClick={() => onDeleteZoom(activeZoom.id)}
						>
							Delete zoom
						</button>
					</fieldset>
				) : (
					<p className="text-xs text-white/50">
						Double-click the zoom track or press “Add zoom”, then select a
						block to edit it.
					</p>
				)}
			</section>
		</aside>
	);
}
