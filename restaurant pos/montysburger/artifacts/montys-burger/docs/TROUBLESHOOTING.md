# Troubleshooting

- **Startup rejects a client key:** choose an entry from `registeredRestaurantClients`; unknown keys fail intentionally.
- **Restaurant ID mismatch:** remove `GRUPINV_RESTAURANT_ID` or make it match the selected client profile ID.
- **Super Admin denied:** confirm sign-in and add the signed-in Clerk user ID to `GRUPINV_SUPER_ADMIN_USER_IDS` using Replit Secrets, then restart the web workflow.
- **Catalog is empty:** confirm the selected profile's menu seed and apply the reviewed database schema to that deployment's development database.
- **Admin config is unavailable:** inspect server logs and database connectivity; the client keeps safe defaults and reports refresh failure.
- **Manager/Kitchen data differs by browser/device:** expected for current demo state; shared production persistence is not implemented.
- **Provider says disconnected:** connect and configure that provider separately; the status card does not provision it.
