# Client onboarding

1. Start from `clients/_restaurant-template/`; register a client key in the registry and a matching catalog file.
2. Set a unique restaurant ID, legal/business name, verified contact channels, currency, locale, timezone, locations, logo, colors, typography, and enabled pages.
3. Replace all sample/placeholder menu data with client-verified products, prices, ingredients, and allergen data. Add licensed client media.
4. Define a reduced feature profile and validate it against the capability dependencies.
5. Build a client-specific storefront theme where the presentation differs; do not copy business logic.
6. Provision a separate Replit deployment, database, Clerk configuration, and integration secrets for the client.
7. Apply the reviewed schema, run tests/build, verify public routes, and confirm role protections.
8. Do not launch real ordering until server-backed order persistence and fulfillment are implemented.
