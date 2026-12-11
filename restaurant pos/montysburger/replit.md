# Monty's Burger

The uploaded Monty's Burger pnpm workspace is the active project source of truth.

## Run & Operate

- Managed workflow `artifacts/montys-burger: web` runs the website.
- `pnpm --filter @workspace/montys-burger run typecheck` — website TypeScript check.
- `pnpm --filter @workspace/montys-burger run test` — original website unit tests.
- Website publishing builds to `artifacts/montys-burger/dist`.
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Full workspace builds need `PORT=19357 BASE_PATH=/ NODE_ENV=production`.
- The Monty's Burger API uses PostgreSQL for content, coupons, live orders, and platform settings. Its schema source is `artifacts/montys-burger/server/schema.sql`; development schema is set up, and production schema changes belong in Replit's Publish flow.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (website content API and the separate API Server artifact)
- DB: PostgreSQL; Drizzle ORM in the shared DB package
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/montys-burger/` — website, menu, SEO data, platform settings, API routes, and static assets.
- `artifacts/api-server/` and `lib/` — API service and shared workspace packages.

## Architecture decisions

- The uploaded pnpm workspace replaces the former root npm app; do not merge work back into that structure.
- Keep legacy staff/owner operations and analytics clearly distinguished from database-backed platform features.
- Preserve the uploaded SEO generator and artifact publishing configuration.

## Product

- Animated restaurant website, menu, cart, WhatsApp order handoff, gallery, FAQ, and Manager/Kitchen/Owner demos.
- Ordering prepares a WhatsApp message; it does not automatically send messages or accept payment.
- Legacy operational state and analytics are browser-local demonstrations, not production-wide analytics or confirmed restaurant revenue.
- Authenticated management actions depend on Clerk and must remain protected.

## User preferences

- The user requested the complete website be republished at `https://montysburger.replit.app/`. Verify actual deployment ownership and URL before claiming this exact address has been updated.

## Gotchas

- Publishing is user-initiated. To keep an already assigned Replit subdomain, republish the project that owns it; a new project cannot assume ownership of that address.
- The Monty's Burger artifact uses managed port 19357 and `BASE_PATH=/`; the full workspace build also needs `PORT=19357`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
