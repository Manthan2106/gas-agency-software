# Feature dependencies and safe behavior

- Product details require the public menu.
- Cart requires the menu; checkout and tracking require the cart/order demo.
- Coupon claims require the cart; owner coupon verification requires coupon claims.
- WhatsApp handoff requires a menu and a configured destination number.
- Disabling a module suppresses its child features in the effective capability view.
- Features marked `unavailable` or `browser_demo` must not be described as connected production services.
- The Juniper Café and empty starter profiles expose browsing only; cart, checkout, WhatsApp, AI, and operations demos are off by default.

Turning off Manager or Kitchen is not yet safe for shared production order fulfillment because there is no server-backed order engine. Those workflows must remain demo-only until a tested alternate operator path is implemented.
