# Inventory integration

Inventory, recipes, stock movements, purchasing, and availability screens use existing browser-local operations state. No server-backed inventory ledger or automatic recipe deduction is claimed.

Keep inventory optional. A future durable inventory module should consume order-completion events through a repository/service boundary, use idempotent stock movements, and preserve manual stock changes. Disabling inventory must not block an otherwise valid order.
