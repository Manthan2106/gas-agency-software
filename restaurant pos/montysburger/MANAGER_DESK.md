# MANAGER_DESK.md
# Monty's Burger — Manager Desk Demo
# GRUPINV Client Project

---

## Purpose and route

The Manager Desk is a role-play operations demo at `/manager-demo?demo=1`. It is intended to demonstrate queue oversight and operational controls using illustrative data. The route is registered by the application at `/manager-demo`; `?demo=1` is the documented demo-entry URL and label, not authentication or a production-mode switch.

## Desk sections and actions

- **Operations / Orders:** View synthetic order board, order details, statuses, source labels, illustrative subtotals, and queue metrics. Generate Demo Order creates a synthetic `demo_web` order from currently available menu items. Manager can accept NEW orders, move ACCEPTED to PREPARING, mark PREPARING orders READY, and mark READY orders COMPLETED. Manager can change priority or directly cancel an order after confirmation.
- **Kitchen:** View the shared order queue and cancellation requests; open `/kitchen-demo?demo=1`. Preparation target (5–30 minutes; default 10) is a demo highlight setting only.
- **Menu Availability:** Toggle an item's demo availability. Public menu cards/details show unavailability and disable ordering; Ask Monty excludes unavailable items or explains when a requested item is unavailable. This is not live inventory.
- **Offers:** Toggle the sample “Sample Smash Combo · demo only” presentation. This does not create a campaign or confirm a real promotion. Displayed offer views/clicks are browser-local website analytics, not historical campaign results.
- **WhatsApp:** Inspect browser-local website handoff intent. A handoff is not a confirmed order; the interface explicitly distinguishes lead/handoff intent from demo orders.
- **Activity:** Review the separate operations state activity feed.

## Cancellation decisions

Kitchen-submitted requests appear in the Manager Desk with their reason. Approving sets status to `CANCELLED`; denying restores the order's previous status (or `NEW` if unavailable) and clears the pending request. Manager may directly cancel an order that is not already completed, cancelled, or awaiting a Kitchen decision. Cancellation is only a demo state transition.

## Local state and limitations

The desk and Kitchen share `montys-operations-demo-v1` in browser `localStorage`; `BroadcastChannel` and the browser `storage` event synchronize tabs in the same browser. This does not sync across devices or to a server. The initial seed is 16 synthetic orders, M041–M056; generated tokens include a random suffix to avoid collisions between simultaneous tabs. Order source labels and prices are illustrative, with no payment recorded.

**Reset Demo** restores seeded orders and defaults for availability, the inactive sample offer, preparation target, and operations activity. It does not clear browser-local analytics events or the separate Kitchen sound preference.

This is not a POS, live inventory tool, customer order intake, payment workflow, staff account, or integration with Monty's staff or kitchen hardware. See `DEMO_DATA_SPEC.md`, `DATA_MODEL.md`, and `ANALYTICS_EVENTS.md` for state/event detail.

---

*GRUPINV x Monty's Burger Project — Demo implementation reference*