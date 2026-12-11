# Data contracts

`src/platform/restaurant-config.ts` validates restaurant identity, currency, locale/timezone, optional contact channels, branding colors/fonts, locations, and enabled storefront pages. `clients/restaurant-registry.ts` rejects unregistered client keys. Each selected deployment has a distinct restaurant ID.

The catalog still adapts the current menu JSON shape. Monty's keeps its existing menu seed; Juniper uses explicitly synthetic café products; the starter catalog is empty. Product modifiers, arbitrary units, and complete café-specific product modeling are not yet implemented.

Platform feature configuration is versioned and audited in PostgreSQL. Legacy orders, inventory, finance, invoices, and analytics remain local demo records.
