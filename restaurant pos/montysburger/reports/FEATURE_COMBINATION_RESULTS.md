# Feature Combination Results

| Combination | Result | Notes |
|---|---|---|
| Default enabled customer + MDS + KDS + ODS | PASS (demo) | Full customer-to-completion browser flow passed |
| Parent menu OFF with dependent features still ON | PASS — rejected | Registry/server preview dependency validation |
| Parent menu plus registered dependents OFF | PASS — isolated API behavior | Catalog endpoint returned 404; no customer records were changed |
| Gallery OFF then restored | PASS — isolated API behavior | Config version and audit/rollback reflected both states |
| Disable ODS Operations parent | PASS — safely rejected | Parent locked; direct API preview/save rejected |
| Disable MDS or KDS | PASS — safely rejected | Required by the current shared demo pipeline |
| Enable unavailable location/campaign/unique-visitor analytics | PASS — rejected | Registry validation |
| AI off | NOT TESTED | Requires authenticated config UI/API cycle |
| Inventory off | NOT TESTED | Demo data retained but entitlement cycle untested |
| Finance, invoices, analytics off | NOT TESTED | No Admin UI session |
| Offers/coupons off | NOT TESTED | No Admin UI session |
| Management or Analysis parent off | NOT TESTED | No Admin UI session |
| ODS-only off with staff order workflow retained | BLOCKED | Current Operations parent gates Owner, Manager, and Kitchen; module is locked until split |
| Minimal/menu-only packages | NOT TESTED | No authenticated config session |

Only the rows explicitly marked PASS were executed. No production config was changed; API mutations ran inside the temporary test schema.
