# Defects and Fixes

| Finding | Severity | Evidence | Change / status |
|---|---|---|---|
| Operations, MDS and KDS entitlements could be disabled while they jointly gate the browser-local order flow | High workflow risk | Source review of App route gates and local order state; registry allowed OFF | Fixed: locked those controls with explicit reasons; validator rejects preview and direct save. Unit and isolated server tests added. |
| Browser E2E script depended on the old Owner initial “Overview” screen | Test-harness defect | First live E2E attempt could not find the old heading; order flow itself continued | Fixed: script opens the new ODS landing then selects Dashboard; full run passed 55/55 with zero console errors. |
| E2E script imported Playwright without declaring it in package dependencies | Test infrastructure | Initial `test:e2e:order` failed with `ERR_MODULE_NOT_FOUND` | Fixed: added Playwright as a development dependency; E2E now runs. |
| Vite Fast Refresh briefly logged invalid-hook errors while provider modules were being edited | Development-only | Historical browser log before the full workflow restart | Resolved by workflow restart; post-restart previews and the final fresh-context E2E run loaded with zero browser errors. |
| Main JS bundle exceeds Vite’s 500 KB advisory threshold | Medium performance follow-up | Production build reports about 1.4 MB minified | Unresolved; build succeeds. |
| Analytics/finance/operations remain browser-local rather than server-backed | Release blocker for production use | Source inspection and app labels | Unresolved by design in this QA pass. |
| Authenticated Super Admin UI and full feature toggles could not be tested without a signed-in browser session | QA blocker | Preview displays secure sign-in gate; actual API unauthenticated requests return 401 | No auth bypass added; requires a real authorized session to finish UI QA. |
