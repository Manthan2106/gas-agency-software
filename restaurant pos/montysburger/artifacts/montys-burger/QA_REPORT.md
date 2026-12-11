# QA Report

**Date:** 2026-10-11  
**Source:** Updated `montys-burger-complete` ZIP in the Monty's Burger artifact.

## Checks run

| Check | Result |
|---|---|
| TypeScript typecheck | Passed as part of `pnpm --filter @workspace/montys-burger run build` |
| Frontend tests | Passed — 71 tests across 10 files |
| Server/API tests | Passed — 10 tests |
| Browser E2E | Passed — 55 checks, 0 failures, 0 console errors; Customer, Manager, Kitchen, and Owner demo tabs |
| Production build | Passed |
| SEO output | Generated metadata for 22 routes and a sitemap with 15 URLs |
| Restaurant profile selection | Monty's, Juniper Café, and blank starter profiles load with their own profile IDs |
| Development schema | Applied `server/schema.sql` to the current development database, including website checkout idempotency/tracking columns; no production database was touched |
| Workflow | `artifacts/montys-burger: web` restarted and is running |
| Public preview | Home, checkout, and tracking SPA routes return 200; live checkout form rendered with a seeded browser cart, without submitting an order |
| Admin route | `/platform-admin` renders its secure sign-in gate when unauthenticated |
| Admin API probes | Unauthenticated config and auth/me requests return 401; synthetic owner mutation is denied; direct Operations/MDS/KDS disable is rejected |
| Admin panel build | Dependency and Platform Health sections compile; authenticated tabs were not browser-verified |
| Owner demo and live report | ODS demo areas remain labeled as demo data; `/owner-live-orders` is a separate Clerk owner-gated report backed by the completed website-order API |
| Owner responsiveness | Passed — Owner area navigation and 390px viewport had no horizontal overflow |
| Controlled Owner area flags | Passed — browser-only config override disabled Store Management and Store Analysis; Dashboard remained visible; server configuration was unchanged |
| Separate Juniper build | Passed — production build succeeded with `VITE_RESTAURANT_CLIENT=juniper-cafe` |

## Not verified or not production-ready

- The development Super Admin allowlist is configured. No authenticated admin UI session was tested because the preview capture has no signed-in user session.
- Default public checkout now creates a PostgreSQL-backed `WEBSITE` live order; Manager acceptance gates its Kitchen visibility, and Manager/Kitchen transitions are persisted. The `?demo=1` browser-local flow remains separate. The isolated database tests cover anonymous creation, authoritative catalog price, idempotent retries, token-protected tracking, Manager/Kitchen lifecycle, and owner reporting.
- The 55-check browser E2E suite still covers the separate demo flow; it is not evidence of Clerk-authenticated customer/Manager/Kitchen/Owner sessions. Live UI order submission was not exercised in the browser because that would create an order in the development restaurant database. Real Clerk role-browser verification remains blocked; no auth bypass was used.
- Inventory, recipes, finance, invoices, and analytics remain browser-local demonstrations; the live staff-order API does not update them.
- Operations, Manager Desk, and Kitchen Display controls remain locked. Do not unlock them until public checkout, the alternate staff workflow, and independent module behavior are integrated and verified together.
- WhatsApp, payments, POS, and other provider integrations are not connected.
- The Juniper Café content is synthetic sample data and must be replaced before publication.
- A clean, independent, sanitized platform-template ZIP was not created: Monty's legacy pages/assets remain coupled to the app. Do not distribute the current Monty's source as a client-neutral template.
- The newly attached extended specification is only partially implemented. Full granular feature coverage, real active-order inspection, export/handoff, and role-by-role feature-toggle browser QA remain outstanding. The Platform Health section reports configuration presence only; it does not probe external services.
- The production build reports a roughly 1.4 MB minified main JavaScript chunk and non-fatal dependency annotation warnings.

## Continuation checks

| Stage | Result | Evidence / remaining limit |
|---|---|---|
| MDS/KDS/ODS independence | PARTIAL; do not unlock | Public checkout now reaches the shared live order queue and owner report; isolated DB tests cover the full Manager/Kitchen lifecycle. Existing feature locks were preserved because Clerk-authenticated role-browser QA and independent module coverage remain incomplete. |
| Inventory and finance | PASS for demo calculations; NOT IMPLEMENTED for live staff orders | Unit tests verify completed-sale COGS, stock deduction, expenses, estimated profit, and repeat-completion idempotency. Live staff orders do not create those records or invoices. |
| Owner Dashboard | PASS for default areas and responsive reflow | Browser check showed all three areas by default, hid two areas under an isolated config override, and observed no horizontal overflow at 390px. Authenticated Super Admin toggle/save/rollback flow remains BLOCKED. |
| Cross-device state | PASS at isolated API/database level; browser-device check blocked | Separate synthetic Manager/Kitchen test identities and a bearer-token customer see persisted status updates; no Clerk-authenticated browser test was run. |
| Reusable neutral template | NOT IMPLEMENTED | Monty's and Juniper profile builds succeed, but the application still contains coupled Monty's pages/assets. No independent client-neutral ZIP was exported. |
| Regression suite | PASS | 71 frontend tests, 10 server tests, 55 demo order-pipeline browser checks, and production builds for Monty's and Juniper passed. |
| Real Super Admin browser session | BLOCKED | The test browser has no signed-in Clerk session. Authentication was not bypassed and fixture identities are not counted as this test. |

