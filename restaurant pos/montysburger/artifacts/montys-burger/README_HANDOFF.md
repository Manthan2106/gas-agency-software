# GRUPINV Restaurant Platform — Handoff

This is an incremental modular-monolith conversion of the updated Monty's Burger ZIP. Monty's remains the default reference storefront. A Juniper Café profile and an empty restaurant starter demonstrate separate client configuration and catalog selection.

## Current status

- Restaurant profiles, color/theme tokens, feature defaults, and sample catalog selection are validated.
- Super Admin feature configuration is server-authorized, versioned, audited, and reversible.
- Owner, Manager, Kitchen, and Super Admin are distinct application roles. Super Admin is never assigned automatically.
- The Owner Dashboard is grouped into Dashboard, Store Management, and Store Analysis.
- Default public checkout now creates PostgreSQL-backed `WEBSITE` orders with server-priced menu items, an idempotency key, and a private tracking token. The Manager accepts an order before it enters Kitchen; status transitions persist and the owner can review website orders at `/owner-live-orders`. `?demo=1` remains a separate browser-local demonstration. Inventory, finance, payments, and invoices are not connected to the live order pipeline.
- WhatsApp, payment, POS, and other provider cards report configuration status; they do not imply a live provider connection.

See `docs/DEMO_VS_PRODUCTION.md` before enabling any customer-facing workflow.

## Development checks

From the workspace root:

```sh
pnpm --filter @workspace/montys-burger run typecheck
pnpm --filter @workspace/montys-burger run test
pnpm --filter @workspace/montys-burger run test:server
pnpm --filter @workspace/montys-burger run build
```

## Restaurant selection

The default server profile is `montys`. Registered profiles:

| Client key | Profile ID | Catalog | Status |
|---|---|---|---|
| `montys` | `montys-burger` | Existing Monty's `menu.json` | Reference storefront |
| `juniper-cafe` | `juniper-cafe` | Synthetic coffee/brunch items | Reuse proof only; replace all sample details before publishing |
| `restaurant-template` | `restaurant-template` | Empty | New-client starter |

For a separate deployment, set `GRUPINV_RESTAURANT_CLIENT` to one registered key. Set `VITE_RESTAURANT_CLIENT` to the same key for a consistent initial frontend fallback. `GRUPINV_RESTAURANT_ID` is optional and, if provided, must match that profile's ID. Invalid or mismatched profile identifiers fail explicitly.

This is **one restaurant per deployment**, not tenant isolation inside one shared app. Give each client its own deployment, database, Clerk configuration, storage, and provider credentials. Never copy Monty's demo or client records into another client's database.

## First Super Admin

The Replit-managed Clerk integration is configured, but no Super Admin is assigned. If the account has not been used in this development app before, create it at `/sign-up` first; development and production Clerk user stores are separate. After signing in, `/platform-admin` shows the Clerk user ID to add to the Replit Secret `GRUPINV_SUPER_ADMIN_USER_IDS`. Restart the web workflow afterward. Do not put the ID in source code or a ZIP. The panel cannot promote a user to Super Admin.

## Database and integrations

Apply the additive statements in `server/schema.sql` to each deployment's own development database before using persistent catalog/configuration or website-order APIs. They were applied to this workspace's development database for this integration; no production database was changed. Review the target before applying elsewhere and plan production schema rollout separately. The schema does not migrate browser-local demo operations to shared production storage.

Live checkout does not collect payment, apply demo coupons/taxes, or send WhatsApp/POS notifications. Order tracking uses an unguessable per-order access token in the URL fragment; the server stores only its hash. Manager, Kitchen, and owner pages remain behind Clerk role checks. Do not unlock MDS/KDS feature flags until role-based browser verification is complete. Finance and inventory remain a separate follow-up phase.

Do not add provider credentials to configuration files, audit entries, or ZIPs. Follow the workspace Secrets flow for credentials and the provider's integration guide for actual WhatsApp, payment, POS, or messaging activation.

## Handoff limits

The Monty's theme, story pages, and legacy product/operations modules are not yet fully extracted into independent packages. The second-client storefront is intentionally small; it proves the selected profile, theme, reduced capability set, and catalog can differ without copying Monty's menu. The starter is not a claim that every business module is production-ready or client-neutral.
