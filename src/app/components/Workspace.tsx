"use client";

import { CaptionStudio } from "../../captions/CaptionStudio";
import { ClipStudio } from "../../clips/ClipStudio";
import { Tighten } from "../../tighten/Tighten";
import { ToolPanel } from "./ToolPanel";
import { toolkit } from "./toolkit";

export function Workspace({ slug }: { slug: string }) {
	if (slug === "tighten") return <Tighten />;
	if (slug === "clips") return <ClipStudio />;
	if (slug === "captions") return <CaptionStudio />;
	return <ToolPanel tool={toolkit.registry.get(slug)} />;
}
