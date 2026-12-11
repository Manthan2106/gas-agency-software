# Complete Pipeline QA

| Flow | Result | Evidence / limit |
|---|---|---|
| Customer menu → cart → checkout → tracking | PASS (demo) | Browser E2E exercised UI and total for quantity 2 |
| Customer order → Manager acceptance | PASS (demo) | E2E same-origin tabs |
| Manager → Kitchen → preparing → ready | PASS (demo) | E2E same-origin tabs |
| Customer READY notification | PASS (demo) | In-app toast verified; no external notification |
| Manager completion → customer/history/Owner metrics | PASS (demo) | UI state and Owner metrics verified |
| Refresh persistence | PASS (same browser profile) | Customer tracking, Manager/Kitchen history, Owner metrics |
| Availability and stale cart protection | PASS (demo) | E2E |
| Cancellation request, approval, denial | PASS (demo) | E2E |
| WhatsApp handoff | PASS (intercepted) | `wa.me` navigation intercepted; no message sent |
| Cross-device state | NOT IMPLEMENTED | State uses browser localStorage/BroadcastChannel |
| Payment and external customer notification | NOT IMPLEMENTED | No live provider connection |
| Automatic inventory/recipe consumption from completed order | NOT VERIFIED | No end-to-end assertion or server-backed pipeline |

The browser E2E run used a fresh browser context, called the demo reset, and ended with the reset assertion. Order state is not a production order record.
