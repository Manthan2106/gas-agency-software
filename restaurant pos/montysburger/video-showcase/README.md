# Monty's Burger Product Showcase

This folder contains a reproducible product-video pipeline built from the existing application.

## Deliverables

- `output/montys-burger-animated-overview.mp4` — separate 63-second motion-graphics overview, 1920×1080, 30 FPS, H.264/AAC
- `output/montys-burger-product-showcase.mp4` — 3:30 master, 1920×1080, 30 FPS, H.264/AAC
- `output/montys-burger-product-showcase-short.mp4` — 50-second short cut
- `output/qa-report.json` — post-render technical QA
- `storyboard.md` — narrative and shot list
- `video-plan.md` — production method and accuracy guardrails
- `video.config.json` — editable durations, captions, viewport, action focus and audio settings
- `scripts/capture.mjs` — real multi-tab screenshots and screen recordings with visible capture-only cursor/click glow
- `scripts/render.mjs` — fixed-source focus animation, stable holds, FFmpeg edit and audio mix
- `scripts/qa.mjs` — codec, resolution, audio, action coverage, black-frame and idle-stability checks
- `scripts/render-overview.mjs` — seven-scene animated project overview built from verified app captures

## Animated overview

To regenerate the separate animated overview after the original screenshots have been captured:

```bash
node video-showcase/scripts/render-overview.mjs
```

The overview uses short eased entrances, a role-flow timeline, real captured UI screens, and the existing original score. It labels the experience as a browser-local demo rather than presenting it as live restaurant infrastructure. It does not overwrite either product-showcase edit.

## Exact regeneration command

With the app workflow running on port 5000:

```bash
node video-showcase/scripts/capture.mjs && node video-showcase/scripts/render.mjs && node video-showcase/scripts/qa.mjs
```

The capture needs Playwright's FFmpeg recording helper installed (`npx playwright install ffmpeg`) and a Chromium executable (`PLAYWRIGHT_CHROMIUM_EXECUTABLE`, default `/repl/tools/bin/chromium`). Each render reads the video paths and precise interaction timings saved in `captures/manifest.json`; re-run capture before re-rendering after a fresh checkout.

The capture script uses `REPLIT_DEV_DOMAIN` automatically. Outside Replit, set `SHOWCASE_BASE_URL`, for example:

```bash
SHOWCASE_BASE_URL=http://127.0.0.1:5000 node video-showcase/scripts/capture.mjs
```

## Editing

Change captions, scene durations, demo item, quantity, action focus, music volume, viewport or encoding settings in `video.config.json`, then rerun the scripts. Ordinary shots stay fixed; motion occurs only in short, eased focus windows around the recorded actions or on the highlighted order/analytics information. The browser footage is framed above the caption rail so controls are never hidden. Captures and intermediates are retained for auditability and future recuts.

## Claims and limitations

The video represents the implemented browser demo. Analytics are labeled demo-only. It does not claim production payments, POS integration, external kitchen integration or real external customer notifications.