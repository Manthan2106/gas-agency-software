# Demo versus production

| Capability | Current status |
|---|---|
| Restaurant feature/configuration | Persisted, server-validated, audited, rollback creates a new version |
| Catalog/content overrides | PostgreSQL-backed API for the selected single deployment |
| Clerk sign-in and platform-admin authorization | Server-checked |
| Role assignment | Clerk metadata update with role audit |
| Monty's storefront | Existing reference experience preserved |
| Juniper café profile/catalog | Synthetic reuse proof only |
| Monty's cart, orders, manager/kitchen | Browser-local demonstration, not cross-device |
| Inventory, recipes, finance, invoices, analytics | Browser-local demonstration data |
| WhatsApp, payments, POS | Not connected by the status cards |
| App-level tenant isolation | One deployment/database per restaurant; not shared-database multi-tenancy |

Do not enable or advertise a demo capability as production-ready solely because the UI renders.
