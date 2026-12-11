# Monty's Burger — Complete project handoff

The active project is the uploaded pnpm workspace. It contains the Monty's Burger site, platform configuration, API server, shared packages, and Super Admin UI.

## Start

1. Run `pnpm install --frozen-lockfile`.
2. Use the managed `artifacts/montys-burger: web` workflow to start the website.
3. Run the checks below before changing or publishing the project.

The website artifact serves on port 19357. Its production build output is `artifacts/montys-burger/dist`; do not copy development files into the published site. The whole workspace build needs `PORT=19357 BASE_PATH=/ NODE_ENV=production`.

## Current features and constraints

- Preserve the existing website, menu, ordering, Manager, Kitchen, and Owner demo flows.
- Phone motion now includes hero effects, the short Hungry portal reveal, Smashed/Seared/Stacked, the Grill sequence, and touch-responsive gallery motion. Preserve reduced-motion accessibility and portrait/landscape behavior.
- Owner Overview and Graph Analysis include daily traffic and engagement charts, peak-day and handoff insights, website demo order statuses, and completed website demo product units.
- Customer receipts and final bills, Owner invoice history/settings, and Manager order-detail bill actions use saved order snapshots. Only completed orders become final bills, cancelled orders are not revenue, payment remains “Not Recorded,” and tax is off unless configured for new orders.
- Traffic charts and headline KPIs use the selected seven- or thirty-day daily synthetic sample. Other synthetic fixture sections have separate thirty-day sample baselines; do not invent daily counts to reconcile them.
- Operational state and analytics in the legacy staff/owner demos are browser-local demonstrations, not production-wide analytics or confirmed restaurant revenue.
- Content, coupons, live orders, and platform settings use PostgreSQL. Clerk protects authenticated management paths; never bypass those checks for preview or tests.
- The development database schema is defined in `artifacts/montys-burger/server/schema.sql`. Production schema changes must go through Replit's Publish flow, not app startup or deployment scripts.
- Keep raw customer queries and sensitive customer/order information out of analytics.
- Ordering opens a prefilled WhatsApp handoff after review; it does not automatically send messages or take payments.
- SEO route metadata, structured data, FAQ, robots, and the sitemap are included. The build generates the static SEO route output. Optional GA4 forwarding is not a connected GA4 account.
- Do not invent business facts. Exact address, map pin, hours, current offers, delivery coverage, allergen claims, and conflicting supplied prices require owner confirmation.
- The latest animation and dashboard changes were verified in development preview; this archive does not claim they have been published.

## Verification at handoff

- 71 website unit tests and 10 server/API tests passed.
- Full workspace typecheck and production build passed with `PORT=19357 BASE_PATH=/ NODE_ENV=production`.
- The website preview was checked in a browser after the development schema was applied.
- Browser checks covered three portrait phone sizes, phone landscape, desktop, forward/reverse scrolling, rotation, touch gallery gestures, reduced motion, navigation cleanup, graph period changes, touch/hover tooltips, empty/populated order graphs, and horizontal overflow.
- An isolated Chromium interaction check verified Owner invoice history/settings, customer final-bill preview, Manager bill actions, a real PDF download, and the print action callback with no page errors. The print dialog was mocked; no physical printer was tested.
- These were browser-emulated phone checks, not physical-device Safari certification.

Useful commands:

```sh
pnpm --filter @workspace/montys-burger run test
pnpm --filter @workspace/montys-burger run test:server
PORT=19357 BASE_PATH=/ NODE_ENV=production pnpm run build
```

Browser scripts require a usable Chromium/Playwright runtime. Adjust their executable path and development URL when moving to a different environment.

## Archive contents

Source, manifests/lockfile, Replit/Vite/TypeScript configuration, public website assets, original reference files, project documentation, tests, reports, and finished showcase/video source assets are included. `FILE_LIST.txt` lists the packaged files.

Installed dependencies, incoming Git history, private metadata, secrets/environment files, old ZIP archives, generated builds, caches, and temporary video renders/recordings are excluded from the uploaded source. Reinstall with `pnpm install --frozen-lockfile`. Browser-local orders and analytics do not transfer in a source ZIP.

## Regenerate the full ZIP

Run `python3 scripts/package-handoff.py`. It creates `handoff/montys-burger-complete.zip` and checks ZIP integrity.

The development-only `/__handoff` page provides a download button. Its middleware serves only the exact handoff archive and is not part of the production build. Regenerate the archive before using that page in an extracted project.