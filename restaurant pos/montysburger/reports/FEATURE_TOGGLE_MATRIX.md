# Feature Toggle Matrix

**Registered:** 37. **Real Admin UI OFF/ON cycles:** 0; no authenticated UI session was available.

| Feature ID | Disable attempt | Dependency / unrelated behavior | Re-enable | Result |
|---|---|---|---|---|
| `storefront.menu` | API test disabled parent and its dependents; catalog returned 404 | Dependency validator rejects leaving dependent features enabled | Not asserted | PARTIAL — API only |
| `storefront.product_details` | Not run | Requires menu | Not run | NOT TESTED |
| `storefront.cart` | Not run | Requires menu | Not run | NOT TESTED |
| `storefront.checkout` | Not run | Requires cart | Not run | NOT TESTED |
| `storefront.offers` | Not run | — | Not run | NOT TESTED |
| `storefront.coupons` | Not run | Requires cart | Not run | NOT TESTED |
| `storefront.coupon_verification` | Not run | Requires coupons | Not run | NOT TESTED |
| `storefront.ai_assistant` | Not run | — | Not run | NOT TESTED |
| `storefront.whatsapp_handoff` | Not run | Requires menu; E2E intercepted external link | Not run | NOT TESTED |
| `storefront.gallery` | API test turned off and rolled back on | Public config reflected saved state | PASS (API rollback) | PASS — simulated API |
| `storefront.faq` | Not run | — | Not run | NOT TESTED |
| `storefront.locations` | Not run | — | Not run | NOT TESTED |
| `storefront.contact` | Not run | — | Not run | NOT TESTED |
| `operations.overview` | Not run | Owner landing and main pipeline UI exercised | Not run | NOT TESTED |
| `operations.manager_desk` | Direct disable rejected | Locked until the shared demo order workflow is separated | N/A | PASS — guard; UI not run |
| `operations.kitchen_display` | Direct disable rejected | Locked because active order state is browser-local | N/A | PASS — guard; UI not run |
| `operations.live_content` | Not toggled | Content CRUD API tests pass | Not run | NOT TESTED |
| `operations.item_availability` | Availability behavior toggled in Manager E2E | Stale cart was rejected; this is not an entitlement toggle | Not an entitlement test | NOT TESTED |
| `management.inventory` | Not run | Browser-local demo state | Not run | NOT TESTED |
| `management.purchasing` | Not run | Browser-local demo state | Not run | NOT TESTED |
| `management.recipes` | Not run | Browser-local demo state | Not run | NOT TESTED |
| `management.expenses` | Not run | Browser-local demo state | Not run | NOT TESTED |
| `management.investments` | Not run | Browser-local demo state | Not run | NOT TESTED |
| `management.costing` | Not run | Browser-local demo state | Not run | NOT TESTED |
| `management.invoices` | Not run | Browser-local demo state | Not run | NOT TESTED |
| `analysis.web_traffic` | Not run | Samples/browser events only | Not run | NOT TESTED |
| `analysis.menu_engagement` | Not run | Samples/browser events only | Not run | NOT TESTED |
| `analysis.order_metrics` | Not run | E2E verified order metrics while enabled | Not run | NOT TESTED |
| `analysis.inventory_metrics` | Not run | Illustrative inventory data | Not run | NOT TESTED |
| `analysis.financial_metrics` | Not run | Illustrative finance data | Not run | NOT TESTED |
| `analysis.location_performance` | Enable rejected by registry | Unavailable | N/A | PASS — unavailable guard |
| `analysis.campaign_attribution` | Enable rejected by registry | Unavailable | N/A | PASS — unavailable guard |
| `analysis.unique_visitors` | Enable rejected by registry | Unavailable | N/A | PASS — unavailable guard |
| `integrations.clerk_auth` | Disable rejected by registry | Required for secure platform access | N/A | PASS — guard; UI not run |
| `integrations.whatsapp_business` | Not available to toggle | Provider not connected | N/A | NOT APPLICABLE |
| `integrations.payment_gateway` | Not available to toggle | Provider not connected | N/A | NOT APPLICABLE |
| `integrations.point_of_sale` | Not available to toggle | Provider not connected | N/A | NOT APPLICABLE |

For counts and source locations see [the complete inventory](FULL_PLATFORM_FEATURE_INVENTORY.md). Automated/API checks use synthetic test identities and isolated data; they are not authenticated Admin UI tests.
