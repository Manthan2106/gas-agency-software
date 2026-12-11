# Deployment

The workspace runs the Monty's artifact through its managed workflow. A separate restaurant deployment must select the same client key in `GRUPINV_RESTAURANT_CLIENT` and `VITE_RESTAURANT_CLIENT`; optional `GRUPINV_RESTAURANT_ID` must match the selected profile ID.

The browser uses `/restaurant-api/...` for this artifact's API so requests do not collide with the workspace-wide `/api` service; Express maps that prefix to its internal `/api/...` routes.

Provision a dedicated database and Clerk setup for each restaurant. Review and apply `server/schema.sql` to that deployment's development database before relying on catalog or platform-config persistence. Do not share one live database between client deployments.

Add the Super Admin allowlist through Replit Secrets, then restart the workflow. Keep provider credentials in Secrets. Publishing and production migration require a separate review; this handoff does not perform either.
