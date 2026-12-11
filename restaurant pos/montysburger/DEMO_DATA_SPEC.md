# DEMO_DATA_SPEC.md
# Monty's Burger — Demo Data Architecture
# GRUPINV Client Project

---

## CRITICAL RULE

All demo data must be:
1. Clearly labeled as "DEMO DATA — Illustrative data. Not actual Monty's performance."
2. Plausible (realistic ranges for a Vadodara cloud kitchen/restaurant)
3. Deterministic (same data appears every time for a given date range)
4. Never confused with real production data

---

## 1. Demo Data Overview

**Time range:** 30 days of synthetic events (rolling)
**Data volume:** Approximately 800–1000 sessions, 3000–4000 events
**Seeding:** Pre-generated into `demo_data.json` — not randomly generated on each load

### Plausible Ranges (for a small restaurant in Vadodara)
- Daily sessions: 20–45 on weekdays, 40–80 on weekends
- Menu view rate: 65–75% of sessions
- AI conversation rate: 30–40% of sessions
- WhatsApp handoff rate: 12–18% of sessions
- Average session duration: 2–4 minutes

---

## 2. Demo Data Files

### `demo_data.json` Structure

```json
{
  "generatedAt": "2026-09-25",
  "isDemo": true,
  "label": "DEMO DATA — Illustrative data. Not actual Monty's performance.",
  "sessions": [...],
  "events": [...],
  "aiConversations": [...],
  "orderIntents": [...],
  "whatsappHandoffs": [...]
}
```

---

## 3. 30-Day Event Seed

### Session Volume by Day of Week (pattern)

| Day | Typical Daily Sessions |
|---|---|
| Monday | 22–28 |
| Tuesday | 20–25 |
| Wednesday | 23–30 |
| Thursday | 25–32 |
| Friday | 38–52 |
| Saturday | 55–78 |
| Sunday | 48–68 |

### Sample Week Data (Day -7 to -1)

```
Day -7 (Mon): 24 sessions, 16 menu views, 8 AI, 4 WA handoffs
Day -6 (Tue): 22 sessions, 14 menu views, 7 AI, 3 WA handoffs
Day -5 (Wed): 27 sessions, 18 menu views, 9 AI, 4 WA handoffs
Day -4 (Thu): 31 sessions, 21 menu views, 12 AI, 5 WA handoffs
Day -3 (Fri): 47 sessions, 34 menu views, 17 AI, 8 WA handoffs
Day -2 (Sat): 68 sessions, 52 menu views, 26 AI, 11 WA handoffs
Day -1 (Sun): 58 sessions, 44 menu views, 21 AI, 9 WA handoffs
```

**30-day totals (pre-calculated):**
- Sessions: 847
- Menu views: 612
- AI opens: 283
- WhatsApp handoffs: 134
- Conversion rate: 15.8%

---

## 4. Product Performance Data (Demo)

### Product Views (30 days)

| Product | Views | % of Product Views |
|---|---|---|
| Double Smash Burger | 312 | 51.5% |
| Chicken Smash Burger | 248 | 40.9% |
| Paneer Burger | 178 | 29.4% |
| Crinkle Fries | 134 | 22.1% |
| Bang Bang Dip | 67 | 11.1% |

### WhatsApp Handoffs by Product

| Product | Handoffs | View→Handoff Rate |
|---|---|---|
| Double Smash Burger | 62 | 19.9% |
| Chicken Smash Burger | 48 | 19.4% |
| Paneer Burger | 24 | 13.5% |
| Fries combo | 18 | — |

### AI Recommendations

| Product | AI Recommended | Rec CTR |
|---|---|---|
| Chicken Smash Burger | 87 | 68% |
| Paneer Burger | 43 | 72% |
| Double Smash Burger | 41 | 75% |

---

## 5. AI Insights Data (Demo)

### Intent Distribution (30 days)

| Intent | Count | % |
|---|---|---|
| PRODUCT_RECOMMENDATION | 108 | 38.2% |
| DIETARY_QUERY | 51 | 18.0% |
| SPICE_QUERY | 40 | 14.1% |
| PRICE_QUERY | 31 | 11.0% |
| PRODUCT_INFO | 28 | 9.9% |
| UNKNOWN | 17 | 6.0% |
| LOCATION_QUERY | 8 | 2.8% |

### Unknown Questions (Demo — plausible gaps)

| Query Text | Count |
|---|---|
| "What shakes do you have?" | 12 |
| "Do you have a kids meal?" | 7 |
| "Do you have dairy-free options?" | 6 |
| "Any gluten-free bun?" | 4 |
| "Do you have paneer tikka?" | 3 |
| "Can I order for tomorrow?" | 3 |
| "Do you deliver to [area]?" | 5 |

**Owner insight these reveal:**
- Shakes/beverages are a missing menu category with demand
- Kids meal potential market
- Dietary accessibility demand (dairy-free, gluten-free)
- Delivery area questions suggest unclear delivery zone communication

---

## 6. Conversion Funnel Data (Demo)

```json
{
  "funnel": [
    { "stage": "Sessions", "count": 847, "pct": 100 },
    { "stage": "Menu Views", "count": 612, "pct": 72.3 },
    { "stage": "Product Views", "count": 489, "pct": 57.7 },
    { "stage": "CTA or AI Interaction", "count": 283, "pct": 33.4 },
    { "stage": "WhatsApp Click", "count": 178, "pct": 21.0 },
    { "stage": "WhatsApp Handoff", "count": 134, "pct": 15.8 }
  ]
}
```

---

## 7. Time-of-Day Distribution (Demo)

Peak ordering hours (WhatsApp handoffs):

| Hour | Handoffs |
|---|---|
| 12:00–13:00 | 18 (lunch) |
| 13:00–14:00 | 21 (lunch peak) |
| 19:00–20:00 | 24 (dinner) |
| 20:00–21:00 | 28 (dinner peak) |
| 21:00–22:00 | 16 |

---

## 8. Conversion Source Data (Demo)

| Source | Sessions | Handoffs | Conv Rate |
|---|---|---|---|
| Direct | 492 (58%) | 78 | 15.9% |
| Instagram | 152 (18%) | 28 | 18.4% |
| Zomato referral | 101 (12%) | 18 | 17.8% |
| WhatsApp link | 68 (8%) | 7 | 10.3% |
| Other | 34 (4%) | 3 | 8.8% |

---

## 9. Sample AI Conversations (Demo)

### Conversation 1 — Product Recommendation

```json
{
  "id": "conv_demo_001",
  "sessionId": "sess_demo_a1b2",
  "startTime": "2026-09-24T13:14:22Z",
  "messages": [
    {
      "role": "user",
      "content": "What should I try first time?",
      "intent": null
    },
    {
      "role": "assistant",
      "content": "Great choice coming to Monty's! For a first visit, the Chicken Smash Burger is perfect — smashed chicken patty, cheese & house sauce. Simple, bold, delicious. Rs.320.",
      "intent": "PRODUCT_RECOMMENDATION",
      "recommendationIds": ["MENU_ITEM_001"]
    }
  ],
  "converted": true,
  "isDemo": true
}
```

### Conversation 2 — Dietary Query

```json
{
  "id": "conv_demo_002",
  "sessionId": "sess_demo_c3d4",
  "messages": [
    {
      "role": "user",
      "content": "What vegetarian options?",
      "intent": null
    },
    {
      "role": "assistant",
      "content": "Our Paneer Burger is the one for you! Paneer patty, cheese & house sauce. Perfectly smashed, deeply satisfying. Rs.299.",
      "intent": "DIETARY_QUERY",
      "recommendationIds": ["MENU_ITEM_003"]
    }
  ],
  "converted": false,
  "isDemo": true
}
```

### Conversation 3 — Unknown Query

```json
{
  "id": "conv_demo_003",
  "sessionId": "sess_demo_e5f6",
  "messages": [
    {
      "role": "user",
      "content": "Do you have milkshakes?",
      "intent": null
    },
    {
      "role": "assistant",
      "content": "I don't have shake information right now. For the latest menu, message us on WhatsApp at 6352013759 — our team will help!",
      "intent": "UNKNOWN",
      "recommendationIds": []
    }
  ],
  "converted": false,
  "wasUnknown": true,
  "isDemo": true
}
```

---

## 10. Live Demo Event Sequence

For the GRUPINV sales demo, the following scripted sequence should be reproducible:

```
Step 1: Open website at /
         → EVENT: page_view (source: direct)
         → DASHBOARD: Session count increments, "Page Viewed: Home" appears in activity

Step 2: Browse hero, scroll to featured
         → EVENT: hero_view, hero_interaction_complete
         → EVENT: menu_item_impression (x3)
         → DASHBOARD: Product views increment, impressions visible

Step 3: Click "Explore Menu" → navigate to /menu
         → EVENT: page_view, menu_view
         → DASHBOARD: "Menu Viewed" appears in activity

Step 4: Click on "Double Smash Burger"
         → EVENT: menu_item_view (Double Smash Burger)
         → DASHBOARD: "Product Viewed: Double Smash Burger" appears

Step 5: Open AI assistant, ask "what should I get?"
         → EVENT: ai_open
         → EVENT: ai_query (PRODUCT_RECOMMENDATION)
         → EVENT: ai_recommendation (MENU_ITEM_001)
         → DASHBOARD: "AI Query: Product Recommendation", "AI Recommended: Chicken Smash Burger"

Step 6: Click "Order" on AI recommendation card
         → EVENT: ai_recommendation_click
         → EVENT: order_intent
         → DASHBOARD: "Recommendation Clicked: Chicken Smash Burger"

Step 7: Continue on WhatsApp
         → EVENT: whatsapp_handoff
         → DASHBOARD: "WhatsApp Handoff: Chicken Smash Burger (Rs.320)" — highlighted

Step 8: Switch to /owner-demo
         → See all 7 steps reflected in:
           - Activity stream (real-time entries)
           - KPI cards (session count, AI opens, handoff count incremented)
           - Funnel (current session path shown)
```

This sequence demonstrates the complete product loop:
**Customer journey → AI → Conversion → Business Intelligence**

---

## 11. Demo Mode Configuration

```typescript
const DEMO_CONFIG = {
  enabled: process.env.NEXT_PUBLIC_DEMO_MODE === "1" || 
           new URLSearchParams(window.location.search).get("demo") === "1",
  label: "DEMO DATA — Illustrative data. Not actual Monty's performance.",
  seedDate: "2026-09-25",  // anchor date for demo data
  aiMode: "deterministic", // rule-based AI, no external API calls
  analyticsMode: "local",  // events stored in memory, not external service
  realTimeEvents: true,    // customer events propagate to dashboard in real time
};
```

---

## 12. Synthetic Manager Desk & Kitchen Operations Seed

The operations demonstration is separate from the 30-day synthetic website analytics fixture described above. Its mutable state is created at runtime and stored locally in each browser profile; it is not loaded from `demo_data.json`.

### Initial order seed

On first use (or when no valid operations state is saved), the app creates 16 synthetic illustrative orders, tokens `M041` through `M056`, with one line item each selected from menu items `MENU_ITEM_001` through `MENU_ITEM_009`. Seeded statuses:

| Status | Seeded count |
|---|---:|
| NEW | 3 |
| ACCEPTED | 2 |
| PREPARING | 3 |
| READY | 3 |
| COMPLETED | 4 |
| CANCEL_REQUESTED | 1 |
| CANCELLED | 0 |

The seed varies timestamps relative to the current time and includes illustrative sources (`counter`, `whatsapp`, `demo_web`, `delivery`), quantities, notes, priorities, and menu-derived subtotals. These labels are scenario data only: no actual orders or payments are represented. Generating an additional demo order selects among currently available menu items at runtime, so generated orders are not deterministic.

### State, synchronization, and reset

- Operations state is saved under `montys-operations-demo-v1` in `localStorage`; `BroadcastChannel` with the same channel name and the `storage` event synchronize tabs in the same browser. There is no server, cross-device sync, or live staff feed.
- Initial settings are a 10-minute preparation target, all menu items set from their static availability, and an inactive sample offer named “Sample Smash Combo · demo only.”
- **Reset Demo** restores the 16-order seed and default availability, offer, preparation target, and operations activity. It does not clear `montys-demo-events-v1` analytics events or the separate kitchen sound preference.
- Analytics actions are separately retained in browser-local storage, marked as demo, and synchronized between same-browser tabs. They are not external analytics or verified transaction records.

### Operational boundaries

Manager and Kitchen actions change only synthetic demo state. Manager may advance orders through acceptance, preparation, ready, and completion, change priority, cancel an order directly, decide Kitchen cancellation requests, change item availability, and adjust the prep target. Kitchen starts preparation and marks orders ready; cancellation is a request requiring manager approval or denial. Marking ready is not payment, pickup, or fulfillment.

Menu availability is demo-only, but affects the public demo menu's availability labels/order controls and Ask Monty's recommendation candidates within the same browser. The offer switch is also demo-only: it controls the explicit sample offer presentation, does not publish a campaign, and does not verify any real promotion.

These routes are role-play demonstration surfaces, not a POS, live KDS, ordering backend, checkout, payment, or automatic WhatsApp order creation. Website WhatsApp links record a browser-local handoff intent only.

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
