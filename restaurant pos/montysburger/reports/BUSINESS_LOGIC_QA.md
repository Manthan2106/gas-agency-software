# Business Logic QA

## Automated coverage

- Finance calculations: `src/finance.test.ts` passed as part of 71 Vitest tests.
- Invoice calculations and documents: `src/invoices.test.ts` passed.
- Operations/order state behavior: `src/operations.test.tsx` and `src/order-pipeline.test.ts` passed.
- Browser order total: E2E verified quantity 2, unit amount 320, total 640; completion and analytics updated in the isolated browser profile.

## Pipeline status

| Requirement | Result |
|---|---|
| Completed website order reflected in Owner demo order counts/value | PASS (browser-local) |
| Recipe/BOM consumption reduces persistent inventory on completion | NOT VERIFIED |
| Purchase and supplier flow updates persistent stock | NOT VERIFIED |
| COGS, revenue, expenses, profit and ROI reconcile from shared records | NOT VERIFIED end-to-end |
| Invoice issue/history/print changes shared financial records | NOT VERIFIED end-to-end |
| Duplicate transaction protection after refresh | Not asserted for business records |

Inventory, expenses, investments, recipes, costing and invoice settings are documented in the registry as browser-local demonstrations. Unit calculations do not establish a production accounting pipeline.
