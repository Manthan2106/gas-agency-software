# Full Platform Feature Inventory

**Source revision inspected:** `1d980c7` plus current uncommitted QA fixes  
**Registry source:** `artifacts/montys-burger/src/platform/feature-registry.ts`  
**Total registered capabilities:** 37

## Source map

| Module | Frontend | API/service |
|---|---|---|
| Customer Website | `src/App.tsx`, `src/pages/ClientHome.tsx`, `Menu.tsx`, `OrderFlow.tsx`, `Other.tsx`, `src/cart.tsx`, `src/components/Chat.tsx`, `src/whatsapp.ts` | Catalog and coupon handlers in `server/app.mjs`; cart and demo checkout use browser storage |
| Operations Dashboard (ODS) | `src/pages/Dashboard.tsx` | Owner content and platform configuration APIs; ODS order state is browser-local |
| Manager Desk (MDS) | `src/pages/Manager.tsx` | Browser-local `OperationsProvider` |
| Kitchen Display (KDS) | `src/pages/Kitchen.tsx` | Browser-local `OperationsProvider` |
| Store Management | `src/components/InventoryOperations.tsx`, `src/components/dashboard/FinanceInventory.tsx`, invoice components | Browser-local demo records and calculations |
| Store Analysis | `src/pages/Dashboard.tsx`, `src/components/dashboard/OwnerGraphAnalysis.tsx`, `src/dashboard-analysis.ts`, `src/analytics.tsx` | Local samples/browser events; not a server-backed analytics service |
| Integrations | `src/platform/capabilities.tsx`, `src/pages/PlatformAdmin.tsx`, `server/auth.mjs` | Clerk auth is configured; WhatsApp Business, payments and POS are not connected |

For every row, defaults and controllability come from the registry; “UI test” means a real Super Admin session changing that switch. Synthetic users in server tests are reported separately and are not counted as UI tests.

| Feature ID | Display name | Module | Required dependency | Default | Super Admin | Existing automated evidence | UI test |
|---|---|---|---|---|---|---|---|
| `storefront.menu` | Public menu | Customer Website | — | On | Yes | API test disables menu with dependents and confirms catalog returns 404 | Not run |
| `storefront.product_details` | Product details | Customer Website | `storefront.menu` | On | Yes | Registry dependency test | Not run |
| `storefront.cart` | Shopping cart | Customer Website | `storefront.menu` | On | Yes | Browser order E2E | Not run |
| `storefront.checkout` | Checkout and order tracking | Customer Website | `storefront.cart` | On | Yes | Browser order E2E; browser-local only | Not run |
| `storefront.offers` | Offers page | Customer Website | — | On | Yes | No toggle test found | Not run |
| `storefront.coupons` | Promo codes and coupon claims | Customer Website | `storefront.cart` | On | Yes | Server quote/claim tests | Not run |
| `storefront.coupon_verification` | Owner coupon verification | Customer Website | `storefront.coupons` | On | Yes | Server authorization/redemption tests | Not run |
| `storefront.ai_assistant` | Menu assistant | Customer Website | — | On | Yes | No toggle test found | Not run |
| `storefront.whatsapp_handoff` | WhatsApp order handoff | Customer Website | `storefront.menu` | On | Yes | Browser E2E intercepts `wa.me`; no message sent | Not run |
| `storefront.gallery` | Gallery | Customer Website | — | On | Yes | Server config off/rollback test | Not run |
| `storefront.faq` | FAQs | Customer Website | — | On | Yes | No toggle test found | Not run |
| `storefront.locations` | Locations | Customer Website | — | On | Yes | No toggle test found | Not run |
| `storefront.contact` | Contact page | Customer Website | — | On | Yes | No toggle test found | Not run |
| `operations.overview` | ODS overview | Operations | — | On | Yes | ODS E2E; landing screenshot; toggle not tested | Not run |
| `operations.manager_desk` | Manager Desk (MDS) | Operations | — | On | **Locked** | Config validator/unit + API preview rejection | Not run |
| `operations.kitchen_display` | Kitchen Display (KDS) | Operations | — | On | **Locked** | Config validator/unit + API preview rejection | Not run |
| `operations.live_content` | Live menu and offers manager | Operations | — | On | Yes | Server content CRUD tests | Not run |
| `operations.item_availability` | Item availability | Operations | — | On | Yes | Browser E2E tests availability behavior, not entitlement toggle | Not run |
| `management.inventory` | Inventory | Store Management | — | On | Yes | Finance/inventory unit tests; no toggle test | Not run |
| `management.purchasing` | Purchases and suppliers | Store Management | — | On | Yes | No toggle test found | Not run |
| `management.recipes` | Recipes and ingredients | Store Management | — | On | Yes | No toggle test found | Not run |
| `management.expenses` | Expenses | Store Management | — | On | Yes | Finance unit tests; no toggle test | Not run |
| `management.investments` | Investments | Store Management | — | On | Yes | Finance unit tests; no toggle test | Not run |
| `management.costing` | Product costing and profitability | Store Management | — | On | Yes | Finance unit tests; no toggle test | Not run |
| `management.invoices` | Invoice management | Store Management | — | On | Yes | Invoice unit tests; browser-local | Not run |
| `analysis.web_traffic` | Website traffic | Store Analysis | — | On | Yes | Analytics unit tests; local samples/events | Not run |
| `analysis.menu_engagement` | Menu engagement | Store Analysis | — | On | Yes | Analytics unit tests; no toggle test | Not run |
| `analysis.order_metrics` | Order metrics | Store Analysis | — | On | Yes | Dashboard analysis tests and order E2E | Not run |
| `analysis.inventory_metrics` | Inventory metrics | Store Analysis | — | On | Yes | Dashboard analysis tests; illustrative data | Not run |
| `analysis.financial_metrics` | Financial metrics | Store Analysis | — | On | Yes | Dashboard analysis tests; illustrative data | Not run |
| `analysis.location_performance` | Location performance | Store Analysis | — | Off | No; unavailable | Registry rejects enabling | Not run |
| `analysis.campaign_attribution` | Campaign attribution | Store Analysis | — | Off | No; unavailable | Registry rejects enabling | Not run |
| `analysis.unique_visitors` | Cross-device unique visitors | Store Analysis | — | Off | No; unavailable | Registry rejects enabling | Not run |
| `integrations.clerk_auth` | Clerk sign-in | Integrations | — | On | **Locked** | Auth/unit and server tests use synthetic identities | Not run |
| `integrations.whatsapp_business` | WhatsApp Business API | Integrations | — | Off | No; unavailable | Not connected | Not run |
| `integrations.payment_gateway` | Payment gateway | Integrations | — | Off | No; unavailable | Not connected | Not run |
| `integrations.point_of_sale` | Point of sale | Integrations | — | Off | No; unavailable | Not connected | Not run |

## Findings

- The current registry has 37 features: 13 live, 18 browser-demo, and 6 unavailable.
- Three registered features are locked: MDS, KDS, and Clerk sign-in. The Operations parent module is also locked.
- 28 available feature switches remain configurable; no authenticated Admin UI off/on cycle was run.
- ODS, MDS, KDS, inventory, finance, invoices and analytics data are browser-local demonstrations, not cross-device production services.
