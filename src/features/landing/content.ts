export const backdrops = [
	{ name: "Violet", swatch: "bg-linear-to-br from-[#6366f1] to-[#a855f7]" },
	{ name: "Sunset", swatch: "bg-linear-to-br from-[#fb923c] to-[#db2777]" },
	{ name: "Ocean", swatch: "bg-linear-to-br from-[#06b6d4] to-[#1d4ed8]" },
	{ name: "Mint", swatch: "bg-linear-to-br from-[#34d399] to-[#0ea5e9]" },
	{ name: "Midnight", swatch: "bg-linear-to-br from-[#0f172a] to-[#475569]" },
	{ name: "Paper", swatch: "bg-linear-to-br from-[#f5f5f4] to-[#d6d3d1]" },
] as const;

export type Backdrop = (typeof backdrops)[number]["name"];

export const gradientOf = (name: Backdrop) =>
	backdrops.find((backdrop) => backdrop.name === name)!.swatch;

export const heroCards = [
	{
		backdrop: "Violet",
		label: "Eased zoom",
		tilt: -9,
		frame: "aspect-video w-32 sm:w-56 lg:w-72",
		windowBar: true,
		extra: "",
	},
	{
		backdrop: "Sunset",
		label: "Window bar",
		tilt: 3,
		frame: "aspect-square w-24 sm:w-48 lg:w-56",
		windowBar: true,
		extra: "-ml-6 mb-6 sm:-ml-10",
	},
	{
		backdrop: "Ocean",
		label: "Vertical 9:16",
		tilt: -3,
		frame: "aspect-[9/16] w-16 sm:w-32 lg:w-40",
		windowBar: false,
		extra: "-ml-6 sm:-ml-10",
	},
	{
		backdrop: "Mint",
		label: "Trimmed",
		tilt: 8,
		frame: "aspect-video w-36 sm:w-52 lg:w-60",
		windowBar: false,
		extra: "-ml-10 mb-3 hidden sm:block",
	},
] as const;

export const shapes = [
	{
		ratio: "16:9",
		size: "1920 × 1080",
		backdrop: "Violet",
		frame: "aspect-video w-[min(80vw,24rem)]",
		tilt: "-rotate-3",
	},
	{
		ratio: "1:1",
		size: "1080 × 1080",
		backdrop: "Sunset",
		frame: "aspect-square w-[min(60vw,16rem)]",
		tilt: "rotate-2",
	},
	{
		ratio: "9:16",
		size: "1080 × 1920",
		backdrop: "Ocean",
		frame: "aspect-[9/16] w-[min(42vw,11rem)]",
		tilt: "-rotate-2",
	},
] as const;

export const limits = [
	"Chrome or Edge on a desktop. Other browsers are untested.",
	"Recordings over about 1.5 GB are refused, because the export is built in memory.",
	"You place the zooms. Browsers do not expose the cursor outside the page, so nothing follows it automatically.",
	"MP4 needs H.264 and AAC encoding in your browser. Otherwise you get a WebM.",
] as const;

export const toolSlugs = [
	"tighten",
	"captions",
	"clips",
	"vertical",
	"subtitle-sync",
	"gif",
	"thumbnail",
	"audio-convert",
] as const;
