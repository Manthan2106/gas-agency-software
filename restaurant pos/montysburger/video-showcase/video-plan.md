# Video Production Plan

## Capture

The capture script launches one Chromium context with four real pages: Customer, Manager, Kitchen and Owner. All pages share the app's browser-local demo state. It creates a real pickup order, advances it through the implemented interfaces, records each verified state at 1920×1080, and fails if the browser reports a console error.

## Edit

Each verified capture becomes a short 30 FPS H.264 scene with:

- a subtle center push-in;
- a branded lower-third caption;
- a chapter number;
- short fade-in and fade-out;
- the original instrumental score mixed at low volume.

The full edit is 3:30. A 50-second short cut uses the strongest workflow beats.

## Quality controls

1. The app workflow itself is exercised during capture.
2. Capture metadata stores the generated order ID, token, URLs and console errors.
3. FFprobe verifies duration, dimensions, frame rate, H.264 video and AAC audio.
4. FFmpeg black-frame detection checks for accidental blank sections.
5. A contact sheet and app preview are reviewed visually before delivery.

## Regeneration

Run from the repository root:

```bash
npm run dev
node video-showcase/scripts/capture.mjs
node video-showcase/scripts/render.mjs
node video-showcase/scripts/qa.mjs
```