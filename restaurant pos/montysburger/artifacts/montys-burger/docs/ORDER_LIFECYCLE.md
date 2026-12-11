# Order lifecycle

Monty's cart, checkout, tracking, Manager, and Kitchen experiences are preserved as browser-local demonstrations. Existing tab/storage synchronization does not provide multi-device persistence, authorization, idempotency, or realtime delivery.

The `operations` module's current statuses are not a production order contract. Do not connect a second client or accept real customer orders until order creation, status transitions, role permissions, snapshots, idempotency, persistence, and an alternate Manager/Kitchen workflow are moved behind the API and tested end to end.
