# Authentication and permissions

Clerk provides sign-in. The server distinguishes Super Admin from restaurant Owner, Manager, and Kitchen. `/platform-admin` and all platform-admin APIs require the allowlisted Super Admin identity; Owner/Manager/Kitchen roles do not confer that access. User role changes are performed server-side and recorded with actor, target, previous/new role, and status.

Bootstrap is manual through the Replit Secret `GRUPINV_SUPER_ADMIN_USER_IDS`. No account is auto-promoted, and the panel does not expose Super Admin assignment by email. Sign up in the development app first if the account is not present there; Replit-managed development and production Clerk users are separate. After sign-in, `/platform-admin` shows the current Clerk user ID for the allowlist. Keep credentials and user allowlists out of source and handoff archives.

Existing browser-demo role switches are not production authorization. Secure each new API before using it for operational data.
