export const NAME = "Monocular";
export const TAGLINE = "Free video tools that run in your browser";

export interface Entry {
	slug: string;
	title: string;
	blurb: string;
	group: string;
	keywords?: string;
	notes?: string;
}

export const groups = [
	"Clips & short-form",
	"Captions & subtitles",
	"Frames & thumbnails",
	"Audio",
	"Compress & convert",
	"Export planning",
] as const;

export const workflows = [
	{ slug: "clips", task: "Cut several clips out of one long video" },
	{ slug: "vertical", task: "Turn landscape footage into a Short or Reel" },

	{ slug: "tighten", task: "Remove silences from a talking video" },
	{ slug: "captions", task: "Edit captions or burn them into a video" },
	{ slug: "video-compress", task: "Make a video small enough to upload" },
	{ slug: "video-to-mp3", task: "Pull the audio out as an MP3" },
];

export const entries: Entry[] = [
	{
		slug: "vertical",
		title: "Vertical (9:16) converter",
		blurb: "Reformat landscape video for Shorts, Reels and TikTok.",
		group: groups[0],
		keywords: "shorts reels tiktok portrait 9:16 reframe",
		notes: "Fill crops the sides to centre the action; Fit adds black bars. Blurred backgrounds are not available yet. Fill re-encodes twice, so long videos take a while.",
	},
	{
		slug: "clips",
		title: "Clip Studio",
		blurb: "Pick several ranges from one video, preview them, and export each clip or all as a ZIP.",
		group: groups[0],
		keywords: "clipper multiple clips timestamps split cut shorts",
		notes: "Clips are re-encoded for accurate cuts and held in memory. MP4 needs H.264/AAC support; otherwise choose WebM.",
	},
	{
		slug: "tighten",
		title: "Silence remover",
		blurb: "Cut dead air from talking-head videos and podcasts, reviewing every cut.",
		group: groups[0],
		keywords: "silence jump cut podcast dead air",
		notes: "Detection is volume-based, so check the cuts before exporting. Files over about 1.5 GB are refused.",
	},
	{
		slug: "video-trim",
		title: "Video trimmer",
		blurb: "Cut a section out of a video.",
		group: groups[0],
		keywords: "clip cut",
	},
	{
		slug: "crop",
		title: "Video cropper",
		blurb: "Keep a rectangle of the picture.",
		group: groups[0],
	},
	{
		slug: "speed",
		title: "Speed changer",
		blurb: "Speed up or slow down a video.",
		group: groups[0],
		keywords: "timelapse slow motion",
		notes: "Audio pitch changes with speed.",
	},
	{
		slug: "gif",
		title: "Video to GIF",
		blurb: "Turn a moment into a looping GIF.",
		group: groups[0],
		notes: "Up to 15 seconds, 300 frames and 800 pixels.",
	},
	{
		slug: "captions",
		title: "Caption Studio",
		blurb: "Edit, split, merge and retime SRT/VTT captions over your video, then export or burn them in.",
		group: groups[1],
		keywords: "subtitle subtitles srt vtt edit burn hardcode",
		notes: "Captions must be UTF-8. Burned-in captions re-encode the whole video in memory (files over about 1.5 GB are refused). Phone-rotated videos are untested. Captions are not generated from speech.",
	},
	{
		slug: "subtitle-sync",
		title: "Subtitle sync fixer",
		blurb: "Fix subtitles that drift or start late.",
		group: groups[1],
		keywords: "srt vtt delay offset",
		notes: "Give one reference cue to fix an offset, or two to fix drift.",
	},
	{
		slug: "subtitle-timing",
		title: "Subtitle timing editor",
		blurb: "Shift a range of cues or retime one cue.",
		group: groups[1],
		keywords: "srt vtt",
	},
	{
		slug: "srt-to-vtt",
		title: "SRT to VTT",
		blurb: "Convert SRT captions to WebVTT.",
		group: groups[1],
		keywords: "subtitle subtitles captions",
	},
	{
		slug: "vtt-to-srt",
		title: "VTT to SRT",
		blurb: "Convert WebVTT captions to SRT.",
		group: groups[1],
		keywords: "subtitle subtitles captions",
	},
	{
		slug: "subtitle-parser",
		title: "Subtitle checker",
		blurb: "Validate and clean up an SRT or VTT file.",
		group: groups[1],
	},
	{
		slug: "thumbnail",
		title: "Thumbnail generator",
		blurb: "Save one frame as an image.",
		group: groups[2],
		keywords: "screenshot still",
	},
	{
		slug: "frames",
		title: "Frame extractor",
		blurb: "Save frames at a fixed interval.",
		group: groups[2],
		keywords: "screenshots stills",
		notes: "Up to 300 frames; each image downloads separately.",
	},
	{
		slug: "fps",
		title: "FPS checker",
		blurb: "Measure frame rate and spot variable frame rate.",
		group: groups[2],
		keywords: "framerate vfr",
	},
	{
		slug: "video-to-mp3",
		title: "Video to MP3",
		blurb: "Extract a soundtrack as MP3.",
		group: groups[3],
	},
	{
		slug: "audio-to-mp3",
		title: "Audio to MP3",
		blurb: "Convert audio files to MP3.",
		group: groups[3],
	},
	{
		slug: "audio-convert",
		title: "Audio converter",
		blurb: "Convert between MP3, WAV, M4A, OGG and FLAC.",
		group: groups[3],
		notes: "M4A and FLAC depend on your browser.",
	},
	{
		slug: "audio-trim",
		title: "Audio trimmer",
		blurb: "Cut a section of audio as WAV.",
		group: groups[3],
	},
	{
		slug: "video-compress",
		title: "Video compressor",
		blurb: "Re-encode a video at a lower bitrate.",
		group: groups[4],
		keywords: "shrink size upload",
		notes: "Choose a bitrate below the original, or the file can grow.",
	},
	{
		slug: "video-resize",
		title: "Video resizer",
		blurb: "Scale a video to a new width.",
		group: groups[4],
		keywords: "1080p 720p",
	},
	{
		slug: "metadata",
		title: "Video inspector",
		blurb: "See duration, codecs and resolution.",
		group: groups[4],
		keywords: "metadata info codec",
	},
	{
		slug: "export-presets",
		title: "Export presets",
		blurb: "Suggested settings for Reels, Shorts and TikTok.",
		group: groups[5],
		notes: "Suggestions, not official platform limits.",
	},
	{
		slug: "aspect-ratio",
		title: "Aspect ratio calculator",
		blurb: "Find a ratio and scale dimensions.",
		group: groups[5],
	},
	{
		slug: "bitrate",
		title: "Bitrate calculator",
		blurb: "Work out the bitrate for a target file size.",
		group: groups[5],
	},
	{
		slug: "file-size",
		title: "File size estimator",
		blurb: "Estimate an export size from its bitrate.",
		group: groups[5],
	},
];
