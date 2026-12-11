# GRUPINV Restaurant Platform — Architecture Audit

**Date:** 2026-10-11  
**Audit source:** the newly attached `montys-burger-complete_(1)_1791541698681.zip` and its two GRUPINV architecture briefs.  
**Scope note:** the updated ZIP is the active source in `artifacts/montys-burger`. Monty's public storefront remains the default deployment profile.

## Executive summary

The ZIP is now the running Monty's reference application with an initial reusable platform layer: typed restaurant profiles, a feature/module registry, persisted platform settings and audit history, server-side role checks, a Super Admin route, and a second sample café profile. The operations, finance, inventory, invoice, and analytics flows remain browser-local demos; this is not yet a multi-user restaurant operations platform.

Keep one deployment and separate database/credentials per restaurant. Preserve Monty's storefront as the reference, extract contracts gradually, and keep compatibility adapters until each replacement is verified. Do not represent the local demo state as shared operations or move it to production without a separate migration plan.

## Initial ZIP baseline (before platform changes)

The updated source ZIP was independently installed and checked before the refactor. These results are historical, not the current verification:

| Check | Result |
| --- | --- |
| Frontend unit tests | 64 passed |
| Server/API tests | 9 passed |
| TypeScript + Vite + SEO production build | Passed; metadata generated for 22 routes and sitemap for 15 URLs |
| Bundle | Build passes, with a warning for a minified JS chunk over 1 MB |
| Dependency installation | npm reported 3 high-severity advisories; review them before handoff |

Those checks do not verify a published deployment or multi-device operations. Historical browser-emulation checks in `AGENT_HANDOFF.md` were not rerun as part of this baseline.

## Current implementation status

- The updated ZIP is active in the Monty's artifact; the managed web workflow serves it.
- The platform has Monty's, Juniper Café, and blank starter profiles. Juniper's catalog is synthetic sample data; the starter profile has an empty catalog.
- Platform feature/config edits persist per deployment and are audited; config rollback is available.
- The separate `/platform-admin` route uses server-side Super Admin authorization. The development allowlist is configured for the user-supplied Clerk ID; the authenticated dashboard has not been visually verified.
- Owner API writes are protected by server-side authentication/role checks. ODS navigation is grouped as Dashboard, Store Management, and Store Analysis.
- Order, inventory, finance, invoice, and analytics records remain browser-local. They are not shared across devices and are labeled as demonstrations.
- WhatsApp, payments, and POS are not live integrations. WhatsApp handoff cannot be enabled without a destination number.
- Browser API calls use `/restaurant-api/...` so requests reach this artifact's Express server instead of the workspace-wide `/api` service.
- The generic profile and docs are present, but Monty's theme/assets and legacy pages are still coupled to the application; a sanitized standalone platform ZIP is not yet validated.

## Current verification (October 11, 2026)

| Check | Result |
| --- | --- |
| TypeScript typecheck | Passed as part of production build |
| Frontend tests | 70 passed across 10 files |
| Server/API tests | 10 passed |
| Production build and SEO generation | Passed; metadata for 22 routes and sitemap for 15 URLs |
| Restaurant profile selection | Monty's, Juniper Café, and blank starter profiles load with their own IDs |
| Development schema | Role-audit table and index are present; no production database changes were made |
| Replit web workflow | Restarted and running |
| Browser preview | Homepage loads without the prior API/config error; `/platform-admin` shows the secure sign-in gate |
| ODS preview | Owner demo opens with three capability-filtered area cards and demo-labeled operational indicators on desktop and mobile |
| Build warnings | Main JavaScript chunk is about 1.4 MB minified; dependency annotations produce non-fatal Rollup notices |
| Admin sign-in verification | Development allowlist secret exists; the preview capture remains signed out, so the authenticated dashboard is not verified |
| Reusable ZIP validation | Not completed: Monty's assets/content remain coupled, so a client-neutral archive was not generated |

The updated October 11 specification is being applied incrementally. This pass adds the ODS three-area landing screen plus feature dependency and configuration-health sections in Super Admin. Full granular feature coverage, active-order dependency enforcement, export/handoff, and complete role-by-role toggle QA remain outstanding. The health section checks configuration presence only, not provider reachability.

## Feature inventory and ownership

### Customer-facing site

- `src/App.tsx` owns routing, shared site header/footer, chat/order overlays, and Monty's customer-demo routes.
- `src/pages/` contains the home, menu/product, FAQ, offers, contact/location/gallery, cart/checkout/tracking, and customer coupon experiences.
- `src/components/home-messy/` and `src/components/home-scroll-effects/` hold Monty's visual effects and gallery. These are client-theme code, not business-engine dependencies.
- `src/data.ts`, `menu.json`, `content-dataset.json`, `src/faq-content.json`, `seo-pages.json`, and `public/assets/` hold a mixture of restaurant-specific content and runtime/demo fixtures.
- `src/ai.ts` and `components/Chat.tsx` implement a deterministic, menu-grounded assistant; no external model is required.
- `src/whatsapp.ts` and order-review components prepare a WhatsApp handoff. They do not transmit an order automatically or take payment.

### Store operations and backoffice

- `src/operations.tsx` is the principal shared state/model hub: order statuses, seeded demo orders, availability, offers, event history, and transitions live alongside React context and browser persistence.
- `src/pages/Manager.tsx`, `Kitchen.tsx`, and `Dashboard.tsx`, plus dashboard/invoice/inventory components, consume that operations state.
- Finance and inventory/recipe/purchase/expense calculations live mainly in `src/finance.ts`; invoice snapshots, tax settings, and records live in `src/invoices.ts`, with PDF/browser-print support in adjacent components.
- Analytics and attribution are implemented in `src/analytics.tsx` and `src/analytics-attribution.ts`.
- Owner, Manager, and Kitchen demo workflows are not the same thing as a production multi-user order system.

### Server, auth, and persistence

- `server/app.mjs` exposes `/api/setup`, `/api/catalog`, `/api/auth/me`, `/api/media/:id`, `/api/owner/*`, and `/api/coupons/*`.
- PostgreSQL tables in `server/schema.sql` store uploaded media, product/content overrides, showcase slides, coupons, and coupon claims. `menu.json` is the product seed.
- Order, inventory, finance, invoice, and analytics demo state is stored in browser `localStorage`; `BroadcastChannel`/the `storage` event synchronize tabs in one browser profile, not separate users/devices.
- Clerk is Replit-managed in this project. Owner and platform-admin routes use server-side authorization; a browser route or hidden link is not treated as a security boundary.
- The development database stores restaurant config, platform audit history, and role-change audit history. This does not make local order or finance state durable.
- `/api/owner` has no persisted organization/restaurant scope. Keep the app single-restaurant per deployment and database for now.

## Dependency map

```text
Monty's client data + assets
  ├─> storefront pages and Monty's motion/theme
  ├─> menu/catalog context
  ├─> cart -> analytics + catalog + coupon quote API
  └─> demo operations context
        ├─> Manager + Kitchen + Owner dashboard
        ├─> finance/inventory/recipe/purchase calculations
        └─> invoice snapshots/PDF/print

Express API
  ├─> menu seed + PostgreSQL repositories for content/media/coupons
  └─> optional Clerk middleware for coupon claims
```

The storefront and business state are not yet separated behind stable domain contracts. `operations.tsx` has direct imports of menu, finance, invoice, catalog, and analytics concerns; presentation pages call this broad context directly. The API does not implement the browser-local order lifecycle.

## Configuration, feature flags, and access gaps

- Validated restaurant identity, branding, currency, locale, contact, location, and storefront configuration now lives in client profiles.
- A central module/feature registry, defaults, dependency validation, effective-feature resolver, and capability-aware route/navigation gates are implemented.
- The platform-admin page can edit restaurant configuration and per-deployment feature settings, preview changes, save them, view audit history, and roll back a prior config.
- Role switching on demo routes is explicitly a local demonstration. It must never grant production permissions.
- Super Admin authorization is implemented and the development deployment allowlist is configured through the Replit Secret `GRUPINV_SUPER_ADMIN_USER_IDS`; access is granted by Clerk user ID, not email or the ordinary role picker.
- A Juniper Café sample and a blank starter profile exist. Monty's data and theme are not yet fully removed from a reusable platform bundle.
- The current order, inventory, and finance behavior is synthetic/local; the reusable platform must label those capabilities honestly until durable production services exist.

## Proposed target and migration plan

Use the existing pnpm/Replit workspace as a **modular monolith**. Keep the customer app and API together in the Monty's artifact for the first deployment, and add small shared libraries only after their contracts stabilize. Keep client-specific theme/assets/content under a Monty's client boundary; keep reusable domain types, configuration validation, capabilities/dependencies, and authorization separate. Avoid microservices and a broad file move.

### Stage 0 — Establish the new ZIP as the working reference — complete

1. Preserve the uploaded ZIP and existing Replit checkpoint; do not delete existing artifacts or browser/DB data.
2. Import the updated app and API into the existing artifact and run it with the managed workflow.
3. Run tests/build in the artifact and retain Monty's public routes and interactions.

### Stage 1 — Configuration and capability contracts — partial

1. Typed, validated profiles exist for Monty's, Juniper Café, and a blank starter. Monty's legacy content and page components are not fully extracted.
2. A feature registry, defaults, dependency validation, and effective configuration are implemented.
3. Compatibility imports remain. Continue extracting after each new client path is tested.

### Stage 2 — Secure administration and persistence — partial

1. Replit-managed Clerk is configured and role checks are enforced on the server.
2. Owner APIs fail closed without the appropriate role.
3. Per-deployment restaurant feature settings and admin/role audit events use the existing Replit database.
4. The first Super Admin must still sign in in the development environment and be added to the deployment allowlist.

### Stage 3 — Super Admin and Owner Dashboard information architecture — partial

1. `/platform-admin` provides the separately authorized config, feature, preview, save, audit, and rollback UI for the single restaurant deployment.
2. ODS navigation is grouped under **Dashboard**, **Store Management**, and **Store Analysis**; its records and calculations are still local demos.
3. Storefront and backoffice routes use profile/capability gates. Role-specific demo screens remain separate from live authorization.
4. Turning off a feature does not delete its local data, but workflow-aware disablement during active production orders is not implemented.

### Stage 4 — Extract stable reusable business boundaries

1. Separate catalog/config, cart/pricing, order lifecycle, inventory/recipes, finance, invoices, analytics, and integrations behind typed service/repository contracts.
2. Keep domain logic independent of Monty's labels, assets, and animation packages; keep the Monty's storefront as a replaceable client/theme.
3. Do not claim production order/inventory synchronization until server persistence, authorization, idempotency, and cross-device freshness exist.

### Stage 5 — Prove reuse and package

1. A distinct synthetic café profile uses different branding/menu data and fewer enabled capabilities.
2. Automated config, role, API, pricing, and storefront/demo tests pass; browser/device and production verification remain incomplete.
3. A clean, sanitized reusable platform ZIP is not yet generated because Monty's-specific pages/assets are still coupled. Do not distribute the current full app as a client-neutral package.
4. Documentation is present; final build results and the QA report must reflect only checks actually completed.

## Risk order and decision gates

1. **Critical:** authorize the first Super Admin only after its development Clerk user exists; keep the allowlist in Replit Secrets.
2. **High:** preserve one restaurant per deployment/database; never expose shared cross-client data until tenant scope is designed and tested.
3. **High:** keep live provider integrations, order persistence, inventory, and finance server-side before claiming multi-user production operations.
4. **Medium:** extract Monty's content/theme before packaging a neutral platform starter.
5. **Medium:** preserve active orders and snapshots when real production workflows are introduced; do not silently delete or mutate records.
6. **Medium:** resolve dependency advisories and the large frontend chunk without broad upgrades that risk the verified baseline.

## Acceptance checks carried forward

- The updated Monty's public experience and all existing paths continue to build and behave as before.
- Invalid capability combinations fail with actionable configuration errors; disabling one module does not crash unrelated paths.
- Admin and owner permissions are enforced server-side; demo routes stay clearly separate from production operations.
- Configuration changes persist, are audited, reach relevant clients, and do not discard existing state.
- A distinct café profile proves client configuration and feature gating, but does not yet prove complete theme/content isolation.
- A sanitized standalone platform ZIP and independent installation validation remain outstanding.

