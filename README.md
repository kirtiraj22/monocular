# Cutbench

Make your screen recordings look professional. Free, open source, runs entirely in your browser: no upload, no signup, no watermark.

Record your screen or drop a recording, then add a gradient background, padding, rounded corners, shadow, an optional window frame, eased zoom-ins and a trim. Export MP4 (or WebM) in 16:9, 1:1 or 9:16.

## Demo flow (30 seconds)
1. Open the site and drop a screen recording (or click "Or record your screen").
2. Pick a background, turn on the window frame.
3. Scrub to a key moment, click "Add zoom at playhead", then click the preview where it should zoom.
4. Trim, choose 1080p, export, and play the result.

## Launch copy
**Product Hunt tagline:** Make screen recordings look professional, free, in your browser.
**X post:** I built a free, open-source demo studio: record or drop a screen recording, add a background, zooms and a trim, and export. It all runs in your browser, so nothing is uploaded. [link]

## Under the hood
Next.js static site. Preview and export share one renderer (`src/studio/scene.ts`); export runs in a worker using Mediabunny and WebCodecs. Older tools live at `/tools`. See `PROJECT_STATUS.md` for the full handover.

## Limits
Chrome or Edge on a desktop. Recordings over about 1.5 GB are refused (results are built in memory). There is no automatic cursor zoom: browsers do not expose the cursor outside the page. Verified with short synthetic clips in Linux Chromium only.

## Run
    npm install
    npm run dev