# Admin Security QA

## Executed

| Check | Result | Evidence |
|---|---|---|
| Unauthenticated `/api/platform-admin/config` | PASS — 401 | Live development API probe |
| Unauthenticated `/api/auth/me` | PASS — 401 | Live development API probe |
| Owner identity reads Admin config | PASS — 403 | Synthetic identity in isolated server test |
| Super Admin role paths and protected role changes | PASS | Isolated server test with mocked Clerk identities |
| Unauthorized owner content writes | PASS — fail closed | Server test |
| Direct attempt to disable locked Operations/MDS/KDS | PASS — 400 | Isolated server test |
| Secret-name leakage in public config | PASS — checked names absent | Public config key/count check |
| Admin route when signed out | PASS — sign-in gate rendered | Preview screenshot |

## Not executed

- Real authorized Clerk session, invalid-password flow, expiration, logout invalidation, or role-specific browser sessions.
- CSRF/browser-origin mutation tests beyond the existing same-origin server tests.
- Authenticated Admin UI feature save/rollback through a real signed-in browser.
- Multi-tenant authorization: deployment uses a fixed restaurant identity; no cross-tenant mutation session was available.

Do not interpret synthetic identity tests as a live Clerk session test. No credentials or session material were read or recorded.
