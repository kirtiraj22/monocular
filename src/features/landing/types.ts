import type { LucideIcon } from "lucide-react";

export interface FooterLink {
	label: string;
	href: string;
}

export interface Swatch {
	name: string;
	className: string;
}

export type FeaturePreview = "zoom" | "framing" | "export";

export interface FeatureItem {
	title: string;
	text: string;
	Icon: LucideIcon;
	preview: FeaturePreview;
}

export interface PricingPlan {
	name: string;
	price: string;
	period: string;
	pro: boolean;
	cta: string;
	href: string;
	blurb: string;
	items: string[];
}
