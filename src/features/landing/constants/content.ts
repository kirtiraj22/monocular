import { Cpu, MousePointer2, Palette } from "lucide-react";
import type {
	FeatureItem,
	FooterLink,
	PricingPlan,
	Swatch,
} from "../types";

/** Point these at real pages before launch. */
export const footerLinks: FooterLink[] = [
	{ label: "Privacy", href: "/privacy" },
	{ label: "Terms", href: "/terms" },
	{ label: "Twitter", href: "https://x.com" },
];

export const specs = [
	"Powered by WebCodecs",
	"60FPS Canvas Render",
	"Zero Upload Latency",
	"Instant MP4 Export",
];

export const swatches: Swatch[] = [
	{
		name: "Aurora",
		className:
			"bg-gradient-to-br from-fuchsia-400 via-indigo-500 to-teal-400",
	},
	{
		name: "Blossom",
		className: "bg-gradient-to-br from-pink-200 via-fuchsia-400 to-sky-400",
	},
	{
		name: "Ember",
		className: "bg-gradient-to-br from-amber-200 via-pink-400 to-indigo-500",
	},
	{
		name: "Twilight",
		className: "bg-gradient-to-br from-sky-400 via-indigo-500 to-rose-400",
	},
];

/** Replace with your checkout URL once billing exists. */
const PRO_URL = "#pricing";

export const features: FeatureItem[] = [
	{
		title: "Spring-Physics Auto-Zoom",
		text: "Auto-follow clicks with smooth bezier curve easing.",
		Icon: MousePointer2,
		preview: "zoom",
	},
	{
		title: "Studio Framing & Backdrops",
		text: "Vibrant gradient presets, padding and corner radius.",
		Icon: Palette,
		preview: "framing",
	},
	{
		title: "Local WebCodecs Engine",
		text: "Render 1080p 60fps MP4s right in your browser.",
		Icon: Cpu,
		preview: "export",
	},
];

export const plans: PricingPlan[] = [
	{
		name: "Starter",
		price: "$0",
		period: "forever",
		pro: false,
		cta: "Start Free",
		href: "/editor",
		blurb: "Essential screen recording for individual creators.",
		items: [
			"Unlimited browser recordings",
			"720p & 1080p MP4 export",
			"Custom gradient backdrops",
			"100% client-side WebCodecs",
		],
	},
	{
		name: "Studio Pro",
		price: "$12",
		period: "/ month",
		pro: true,
		cta: "Upgrade to Pro",
		href: PRO_URL,
		blurb: "The complete browser studio for professional teams.",
		items: [
			"4K 60fps WebCodecs export",
			"Spring-physics auto-zoom presets",
			"Custom brand wallpapers & cursor styles",
			"No watermarks & priority encoding",
			"Custom aspect ratios & templates",
		],
	},
];
