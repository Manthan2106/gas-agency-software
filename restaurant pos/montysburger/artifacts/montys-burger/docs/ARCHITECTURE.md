# Architecture

The app remains a single deployable Express + Vite application. `clients/` contains validated restaurant profiles and default feature selections; `src/platform/` contains the feature registry, dependency validation, and capability context; `server/platform-config.mjs` persists configuration versions and audit events; `server/app.mjs` protects administration endpoints.

`App.tsx` keeps Monty's existing route/theme as the reference and selects a small generic storefront for non-Monty profiles. The API catalog selects the profile's JSON seed. `src/operations.tsx`, finance, invoice, and analytics code are not yet separated behind server repositories; their demo data remains browser-local.

Data isolation is achieved operationally by deploying one client per app/database. The current app does not provide shared-database tenant isolation for catalog, orders, inventory, finance, or files.
