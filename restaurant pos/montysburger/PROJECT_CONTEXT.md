# PROJECT_CONTEXT.md
# Monty's Burger — Digital Growth System
# GRUPINV Client Project

---

## Project Overview

| Field | Value |
|---|---|
| **Project** | Monty's Burger — Digital Growth System |
| **Client** | Monty's Burger (via GRUPINV) |
| **Lead Agency** | GRUPINV |
| **Document Author** | Claude (Lead Product Architect) |
| **Document Version** | 1.0 |
| **Timestamp** | 2026-09-25 |
| **Current Phase** | Phase 0 — Research, Architecture & Documentation |
| **Next Phase** | Phase 1 — Replit Design System + Shell (via PROMPT.txt) |

---

## Product Definition

This is not a restaurant website.

This is the **Monty's Digital Growth System** — a premium interactive digital restaurant experience that:

1. Attracts customers through visual food storytelling
2. Helps them discover what to order via AI-assisted menu discovery
3. Converts high-intent visitors toward WhatsApp / order actions
4. Captures behavioral intelligence via event analytics
5. Gives the restaurant owner meaningful, actionable intelligence

---

## Current Demo Implementation — Manager Desk & Kitchen

The browser demo now also includes synthetic restaurant operations views at `/manager-demo?demo=1` and `/kitchen-demo?demo=1`. The Manager Desk and Kitchen board share demo operations state across tabs in the same browser using `localStorage`, `BroadcastChannel`, and the browser storage event. Initial state contains 16 illustrative synthetic orders; staff actions, item availability, a sample-offer switch, and preparation target are browser-local only. A reset restores the seeded operations state.

This is a front-end demonstration, not a restaurant integration: it creates no real POS or customer orders, takes no payment, and does not communicate with Monty's staff or kitchen hardware. The separate analytics stream is also browser-local. Menu availability toggles affect the public menu ordering controls and Ask Monty recommendations in the same browser. The offer switch only changes the explicitly sample/demo offer presentation; it does not publish or confirm a promotion.

See `MANAGER_DESK.md`, `KITCHEN_OPERATIONS.md`, and `DEMO_DATA_SPEC.md` for behavior and data boundaries.

---

## Responsibility Split

### Claude (Complete)
- Research — brand, content, design references
- Content/media dataset creation
- Information architecture
- Feature definitions
- AI pipeline design
- RAG architecture
- WhatsApp automation architecture
- Analytics/event architecture
- Owner dashboard requirements
- Demo data architecture
- Backend/data model design
- Component reference identification
- Animation conceptual definitions
- Accessibility/performance requirements
- Demo video narrative flow
- All project documentation
- PROMPT.txt for Replit

### Replit (Next Phase)
- Final visual design
- Responsive UI implementation
- Frontend/backend implementation
- Creative layout decisions
- Animation implementation
- Hero implementation
- Menu experience
- AI assistant implementation
- Dashboard UI
- Analytics UI
- Data wiring
- Testing
- Mobile optimization
- Demo mode
- Final polish

---

## Architectural Decision Records (ADRs)

### ADR-001: Primary Design Reference
**Decision:** EMBERJACK (`tasty-spinach-226445.framer.app/`) is the primary website experience reference.
**Rationale:** EMBERJACK demonstrates the required level of product-first confidence, oversized editorial typography, commercial food photography presentation, and premium motion language suited to a smash burger brand.
**Impact:** Replit must study EMBERJACK as the quality benchmark. Not a template to clone — a bar to meet or exceed with Monty's identity.

### ADR-002: Rocket Smash Reference Retired
**Decision:** Rocket Smash Gourmet Burger is NOT a primary design reference.
**Impact:** No Rocket Smash assets or layout cloning.

### ADR-003: Claude vs Replit Scope Boundary
**Decision:** Claude owns architecture/documentation. Replit owns visual design + implementation.
**Impact:** Claude must not over-specify pixels. Replit must not invent system architecture.

### ADR-004: AI Safety — No Hallucination Policy
**Decision:** The AI assistant must NEVER invent products, prices, ingredients, allergens, hours, addresses, or offers.
**Impact:** All AI responses grounded in verified structured JSON knowledge sources only.

### ADR-005: Demo vs Production Separation
**Decision:** All demo/fake data must be visibly labeled. No fake integrations implied as real.
**Impact:** Explicit DemoProvider / ProductionProvider adapter pattern. DEMO DATA label on all synthetic metrics.

### ADR-006: Data-Driven Menu
**Decision:** Menu content never hardcoded into components. All menu data lives in menu.json.

### ADR-007: Brand-First Technology
**Decision:** The product must feel like Monty's first, technology second.

### ADR-008: WhatsApp as Primary Conversion Channel
**Decision:** WhatsApp click-to-chat with prefilled structured message is the primary conversion mechanism.

---

## Verified Business Information

| Field | Value | Status |
|---|---|---|
| Brand Name | MONTY'S | VERIFIED_CLIENT |
| Full Tagline | "Perfectly Smashed. Deeply Satisfying." | VERIFIED_CLIENT |
| WhatsApp / Phone | 6352013759 | VERIFIED_CLIENT |
| City | Vadodara, Gujarat | VERIFIED_PUBLIC |
| Service Types | Dine In, Takeaway, Delivery | VERIFIED_CLIENT |
| Cuisine | Smash Burgers (Chicken + Paneer) | VERIFIED_CLIENT |
| Price Range | Rs.299 - Rs.439 | VERIFIED_CLIENT |

---

## Key Design Signals (from Menu Images)

### Color Palette
- **Primary**: Deep maroon/burgundy (dark wine red) — approx #5C1A2E
- **Secondary**: Cream/off-white — approx #F5EDD4
- **Accent**: Amber/warm gold — approx #E8A020
- **Pattern**: Black & white checkerboard border motif
- **Photography tone**: Dark, warm amber, moody

### Brand Voice Signals (VERIFIED_CLIENT)
- "Perfectly Smashed. Deeply Satisfying."
- "Good Burgers Happier Days"
- "Burgers Make Everything Better"
- "Good Food. Good Mood."
- "Smashed with love"
- "Same Burgers Bigger Smiles"
- "Little Extras Big Happiness"
- "Fries Hit Different"
- "Simple Bold Delicious"

---

## Unknown / Pending

| Field | Status |
|---|---|
| Additional menu categories (shakes, beverages) | TBC_FROM_CLIENT |
| Exact store address | TBC_FROM_CLIENT |
| Google Maps link | TBC_FROM_CLIENT |
| Opening hours | TBC_FROM_CLIENT |
| Second/additional locations | TBC_FROM_CLIENT |
| Allergen information | TBC_FROM_CLIENT |
| Seasonal offers | TBC_FROM_CLIENT |
| Founding year/story | TBC_FROM_CLIENT |

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
