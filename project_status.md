# Project Status and Handover

## Product
Cutbench: an open-source, browser-based screen demo editor (a free, no-install take on Screen Studio). Goals: a portfolio piece, GitHub stars, Product Hunt users, attention from YC-backed startups. Constraints: $0, no paid APIs, all processing local, files never uploaded, no source-code comments.

## State
- Homepage `/` is a marketing page: `src/app/page.tsx`, `src/app/home.css`, display font Anton via `@fontsource/anton`. Sky-to-lime gradient hero, floating cards, features, how-it-works, closing call to action.
- Editor `/editor`: `src/studio/Editor.tsx` (state, recording, playback loop, worker control), `Timeline.tsx` (ruler scrubbing, trim handles, draggable and resizable zoom blocks, double-click to add a zoom), `editor.css`. Preview and export share one renderer, `scene.ts`.
- Editor features: record the screen (Mediabunny media-stream sources, WebM/VP9) or drop a file; 6 gradient backgrounds, padding, corner radius, shadow, optional window bar; 16:9, 1:1 and 9:16 output; zooms that ease in and out, with click-to-set focus; trim; Space to play and pause; export 1080p or 720p as MP4 (H.264/AAC), or WebM if the browser cannot encode H.264/AAC.
- `/tools` is a searchable directory of 25 older utilities, plus Silence remover (Tighten), Clip Studio, Caption Studio and a vertical converter. They work but are secondary.
- `DemoStudio.tsx` and `studio.css` were removed (replaced by the editor). Delete them if they still exist.

## Verified (Linux Chromium, short synthetic clips only)
- Editor: double-click adds a zoom; dragging moves it; dragging the trim handle shortens the clip; 1080p MP4 export (H.264/AAC) matched the trimmed length; frames showed the background, window bar, rounded corners, shadow and correct zoom timing.
- Recording with Chromium's fake screen device produced a loadable file with a real duration.
- Homepage rendered and was compared visually with the design reference.
- Older tools: trim, resize, crop, speed (WebM), GIF, thumbnail, frames, FPS, metadata, video and audio to MP3, audio convert (MP3, WAV, OGG), audio trim, vertical converter (WebM), subtitle tools (11 unit tests), calculators, Silence remover, Clip Studio (MP4 and ZIP), Caption Studio (edit, export, burn-in MP4), batch ZIP.

## Not verified / known gaps
- Recording a real screen, system audio, and real-world recordings; Windows and macOS Chrome and Edge; Firefox and Safari.
- Long or large recordings: output is built in memory and files over about 1.5 GB are refused.
- The editor is desktop-only (side panel hidden below 800 px) and untested on touch devices.
- No automatic cursor-based zoom: browsers do not expose the cursor outside the page.
- Not built: GIF export, custom image backgrounds, device frames, cursor effects, captions in the editor.
- MP4 export needs H.264/AAC encoding in the browser; otherwise a WebM with a note.
- The preview plays the original file, not the exported one; export frame rate is capped at 30.
- Older tools: M4A and FLAC output unverified; the compressor can enlarge files; vertical converter Fill re-encodes twice.
- Product name "Cutbench" is a placeholder (`NAME` in `src/app/catalog.ts`).

## Next steps (priority order)
1. Test the editor on real recordings and on Windows and macOS Chrome and Edge; fix issues.
2. Record a README demo GIF or video, deploy to Vercel (the free Hobby plan is non-commercial, fine for a free tool), and check that `/tools/<slug>` and `/editor` routes work.
3. Editor polish: mobile layout, image backgrounds, GIF export, undo and redo, remember the last look, keyboard shortcuts.
4. Motion-based zoom suggestions (frame-difference heuristic), clearly labelled as suggestions.
5. Stream output to OPFS for large recordings.

## Architecture map
- `src/studio/scene.ts`: pure renderer shared by preview and export (`drawScene`, `layout`, `zoomAt`, `outputSize`). Change visuals only here so preview and export stay identical.
- `src/studio/export.worker.ts`: Mediabunny `Conversion` with a per-frame `process` hook that calls `drawScene`; picks MP4 (H.264/AAC) or WebM.
- `src/studio/Editor.tsx`, `Timeline.tsx`, `editor.css`: the editor UI.
- `src/tighten/`, `src/clips/`, `src/captions/`: standalone tools (silence remover, multi-clip with ZIP, caption editor with burn-in), each with its own worker where needed.
- `src/core`, `src/engines`, `src/tools`, `src/workers`: tool registry, executors, provider-independent media engine (Mediabunny operations), generic worker. Add a tool: define it, list it in `src/tools/index.ts`, add an entry in `src/app/catalog.ts` (slug = tool id).
- `src/app`: Next.js app router with static export (`output: 'export'`). `catalog.ts` drives the directory and tool pages; `components/Workspace.tsx` maps special slugs (`tighten`, `clips`, `captions`) to their studios.
- Dependencies: next, react, react-dom, mediabunny, @mediabunny/mp3-encoder, gifenc, @fontsource/anton.

## How to run and verify
- `npm install`, `npm run dev`, then open `/` and `/editor`. Checks: `npm run typecheck`, `npm run lint`, `npm test` (11 tests), `npm run build`.
- Smoke tests were Playwright (Python) against a static server of `out/`. The server must map `/path` to `path.html` (Next export writes `tools/<slug>.html` plus a same-named directory). Generate test media with ffmpeg and check outputs with ffprobe and extracted frames. These scripts are not saved in the repo.
- Playwright's Chromium here encodes H.264 but not AAC, has no WebGPU, and cannot reach Hugging Face.

## Conventions and pitfalls
- No source-code comments. Avoid new dependencies unless needed.
- The owner copies files by hand: deliver complete contents of each new or changed file with its path; no ZIPs; keep explanations short; never claim something works without testing it.
- Mediabunny: `Conversion` `video.process(sample)` receives source-timeline timestamps even when `trim` is set; `sample.draw(ctx, x, y, w, h)` draws a frame; audio is copied when the source codec equals the target.
- Workers must be created inline as `new Worker(new URL('./file.ts', import.meta.url), { type: 'module' })`. Server components cannot pass tool objects to client components; resolve tools inside a client component.
- Next 16: route `params` is a Promise. Be careful with first-match text replaces (one earlier catalog edit hit the `workflows` array by accident).
- `globals.css` styles bare `main`, `nav`, `button`, `input`, `select`; the homepage and editor use their own class names to avoid it.