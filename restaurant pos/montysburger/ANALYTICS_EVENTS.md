# ANALYTICS_EVENTS.md
# Monty's Burger — Event Analytics Architecture
# GRUPINV Client Project

---

## Analytics Philosophy

**Goal:** Capture meaningful behavioral intelligence without tracking personal information.
**Privacy principle:** No PII. Anonymous session IDs only.
**Business principle:** Every event must answer a question the owner would actually ask.

---

## 1. Session Model

```typescript
interface Session {
  sessionId: string;        // Anonymous random ID
  startTime: string;        // ISO timestamp
  referrer: string;         // Where they came from (domain only, no full URL)
  device: "mobile" | "tablet" | "desktop";
  isDemo: boolean;          // true if ?demo=1 active
}
```

Sessions are created on first page load. They persist until 30 minutes of inactivity or browser close.

---

## 2. Complete Event Catalog

### 2.1 Navigation Events

#### `page_view`
```json
{
  "event": "page_view",
  "sessionId": "sess_abc123",
  "page": "/menu",
  "pageTitle": "Menu — Monty's Burger",
  "referrerPage": "/",
  "device": "mobile",
  "timestamp": "2026-09-25T10:00:00Z",
  "isDemo": false
}
```

---

### 2.2 Hero Events

#### `hero_view`
Fired when hero section is visible in viewport for 2+ seconds.
```json
{
  "event": "hero_view",
  "sessionId": "",
  "device": "",
  "timestamp": ""
}
```

#### `hero_interaction_complete`
Fired when user scrolls past hero and smash interaction triggers.
```json
{
  "event": "hero_interaction_complete",
  "sessionId": "",
  "interactionType": "scroll_smash",
  "timestamp": ""
}
```

---

### 2.3 Menu Events

#### `menu_view`
```json
{
  "event": "menu_view",
  "sessionId": "",
  "source": "nav" | "hero_cta" | "featured_section" | "ai_recommendation",
  "timestamp": ""
}
```

#### `menu_category_view`
```json
{
  "event": "menu_category_view",
  "sessionId": "",
  "category": "burgers" | "add-ons" | "crinkle-fries",
  "timestamp": ""
}
```

#### `menu_search`
```json
{
  "event": "menu_search",
  "sessionId": "",
  "query": "chicken",
  "resultCount": 2,
  "timestamp": ""
}
```

#### `menu_filter`
```json
{
  "event": "menu_filter",
  "sessionId": "",
  "filterType": "dietary",
  "filterValue": "veg",
  "resultCount": 1,
  "timestamp": ""
}
```

#### `menu_item_impression`
Fired when a product card enters the viewport.
```json
{
  "event": "menu_item_impression",
  "sessionId": "",
  "productId": "MENU_ITEM_001",
  "productName": "Chicken Smash Burger",
  "category": "burgers",
  "price": 320,
  "sourceSection": "featured" | "menu_grid",
  "position": 1,
  "timestamp": ""
}
```

#### `menu_item_view`
Fired when user opens product detail or hovers >2s on card.
```json
{
  "event": "menu_item_view",
  "sessionId": "",
  "productId": "MENU_ITEM_001",
  "productName": "Chicken Smash Burger",
  "category": "burgers",
  "price": 320,
  "sourceSection": "menu_grid",
  "timestamp": ""
}
```

#### `menu_item_cta`
Fired when user clicks "Order" or "Add" on a product card.
```json
{
  "event": "menu_item_cta",
  "sessionId": "",
  "productId": "MENU_ITEM_001",
  "productName": "Chicken Smash Burger",
  "category": "burgers",
  "price": 320,
  "ctaType": "order_whatsapp" | "view_detail",
  "timestamp": ""
}
```

---

### 2.4 AI Events

#### `ai_open`
```json
{
  "event": "ai_open",
  "sessionId": "",
  "source": "homepage_section" | "floating_button" | "menu_page" | "product_page",
  "timestamp": ""
}
```

#### `ai_query`
```json
{
  "event": "ai_query",
  "sessionId": "",
  "queryText": "I want something spicy",
  "intent": "SPICE_QUERY",
  "turnNumber": 1,
  "timestamp": ""
}
```

#### `ai_recommendation`
```json
{
  "event": "ai_recommendation",
  "sessionId": "",
  "recommendationIds": ["MENU_ITEM_001"],
  "intent": "SPICE_QUERY",
  "confidence": 0.9,
  "turnNumber": 1,
  "timestamp": ""
}
```

#### `ai_recommendation_click`
```json
{
  "event": "ai_recommendation_click",
  "sessionId": "",
  "productId": "MENU_ITEM_001",
  "productName": "Chicken Smash Burger",
  "action": "view" | "order",
  "timestamp": ""
}
```

#### `ai_unknown_question`
```json
{
  "event": "ai_unknown_question",
  "sessionId": "",
  "queryText": "Do you have a kids meal?",
  "intent": "UNKNOWN",
  "timestamp": ""
}
```
**Owner dashboard value:** These unanswered questions reveal product gaps and customer demand signals.

#### `ai_handoff`
```json
{
  "event": "ai_handoff",
  "sessionId": "",
  "handoffType": "whatsapp",
  "productContext": ["MENU_ITEM_001"],
  "conversationLength": 3,
  "timestamp": ""
}
```

---

### 2.5 WhatsApp Events

#### `whatsapp_click`
```json
{
  "event": "whatsapp_click",
  "sessionId": "",
  "source": "nav" | "hero" | "product_card" | "product_detail" | "ai_chat" | "floating_button" | "footer",
  "productContext": ["MENU_ITEM_001"],
  "estimatedTotal": 320,
  "timestamp": ""
}
```

#### `whatsapp_handoff`
Fired when WhatsApp URL is opened (wa.me link clicked).
```json
{
  "event": "whatsapp_handoff",
  "sessionId": "",
  "productIds": ["MENU_ITEM_001"],
  "messagePreview": "Chicken Smash Burger x1",
  "source": "product_card",
  "timestamp": ""
}
```

---

### 2.6 Offer Events

#### `offer_view`
```json
{
  "event": "offer_view",
  "sessionId": "",
  "offerId": "OFFER_001",
  "offerTitle": "TBC",
  "timestamp": ""
}
```

#### `offer_click`
```json
{
  "event": "offer_click",
  "sessionId": "",
  "offerId": "OFFER_001",
  "ctaType": "order" | "learn_more",
  "timestamp": ""
}
```

---

### 2.7 Location Events

#### `location_view`
```json
{
  "event": "location_view",
  "sessionId": "",
  "locationId": "LOC_001",
  "city": "Vadodara",
  "timestamp": ""
}
```

#### `directions_click`
```json
{
  "event": "directions_click",
  "sessionId": "",
  "locationId": "LOC_001",
  "platform": "google_maps",
  "timestamp": ""
}
```

---

### 2.8 Video Events

#### `video_start`
```json
{
  "event": "video_start",
  "sessionId": "",
  "videoId": "HOME_SMASH_VIDEO_01",
  "section": "smash_process",
  "timestamp": ""
}
```

#### `video_complete`
```json
{
  "event": "video_complete",
  "sessionId": "",
  "videoId": "HOME_SMASH_VIDEO_01",
  "section": "smash_process",
  "watchedPercent": 100,
  "timestamp": ""
}
```

---

### 2.9 Conversion Events

#### `order_intent`
Fired when user has selected a product and is about to go to WhatsApp.
```json
{
  "event": "order_intent",
  "sessionId": "",
  "productIds": ["MENU_ITEM_001"],
  "estimatedTotal": 320,
  "source": "product_card" | "ai_recommendation" | "featured",
  "timestamp": ""
}
```

---

### 2.10 Manager Desk & Kitchen Operations Events (Browser-local demo)

The operations demonstration records the following additional event names through the same local analytics provider. These events describe synthetic state changes and do not prove that a restaurant accepted, prepared, or completed a real order.

| Event | Meaning |
|---|---|
| `demo_order_created` | Generated a synthetic demo order |
| `manager_order_accepted` | Manager accepted a synthetic order |
| `kitchen_preparation_started` | Kitchen moved an order into preparation |
| `kitchen_order_ready` | Kitchen marked an order ready |
| `manager_order_completed` | Manager marked a synthetic order completed |
| `kitchen_cancel_requested` | Kitchen requested cancellation, with a reason |
| `manager_cancel_approved` | Manager approved a kitchen cancellation request |
| `manager_cancel_denied` | Manager denied a request; order returns to its prior status |
| `manager_order_cancelled` | Manager directly cancelled a synthetic order without a kitchen request |
| `manager_order_priority_changed` | Manager changed order priority |
| `menu_item_enabled` / `menu_item_disabled` | Changed demo menu availability |
| `demo_offer_enabled` / `demo_offer_disabled` | Switched the sample demo offer on or off |
| `demo_operations_reset` | Reset the operations demo seed |

`demo_seed_loaded` is an operations activity-feed entry, not a tracked analytics event. The operations activity feed is maintained separately inside the `montys-operations-demo-v1` state; it is not itself the analytics event log. A Manager direct cancellation and an approved Kitchen cancellation both currently use the analytics name `manager_cancel_approved`. The Manager Desk's WhatsApp section filters out activity whose page is a Manager/Kitchen demo route, and website handoffs remain intent-only, not confirmed orders.

### Browser-local persistence and synchronization

The implemented analytics provider stores up to 200 recent events under `montys-demo-events-v1` in `localStorage` and synchronizes events between same-browser tabs using `BroadcastChannel` (`montys-demo-analytics-v1`) and the storage event. A session identifier is kept in `sessionStorage`. These events are marked `isDemo: true`; no external analytics endpoint is called by this demo. The Manager Desk's Reset Demo does not clear this separate analytics history. This implementation detail supplements the broader provider abstraction below; production analytics remains a separate future integration.

---

## 3. Conversion Funnel Definition

```
page_view (baseline: 100%)
    ↓
menu_view (% who view menu)
    ↓
menu_item_view (% who view a product)
    ↓
menu_item_cta OR ai_recommendation_click (% who take product action)
    ↓
order_intent (% who initiate order)
    ↓
whatsapp_handoff (% who complete WhatsApp handoff)
    ↓
[verified_order — only when POS integration exists]
```

---

## 4. Owner Dashboard Questions → Event Mapping

| Owner Question | Events Used |
|---|---|
| Which burgers attract attention? | `menu_item_impression`, `menu_item_view` |
| Which products get WhatsApp clicks? | `whatsapp_click` with productContext |
| What do customers ask AI about? | `ai_query` intent distribution |
| Which price ranges are requested? | `ai_query` constraint extraction (price) |
| What AI questions cannot be answered? | `ai_unknown_question` queryText |
| Where do customers drop out? | Funnel: `menu_item_view` → `order_intent` dropout |
| Which offers get engagement? | `offer_view`, `offer_click` |
| Which AI questions convert? | `ai_recommendation_click` → `whatsapp_handoff` |
| What time of day is busiest? | `page_view` timestamp distribution |

---

## 5. Demo Analytics Data

See `DEMO_DATA_SPEC.md` for 30-day synthetic event dataset.

All demo metrics must be labeled: "DEMO DATA — Illustrative data. Not actual Monty's performance."

---

## 6. Provider Abstraction

```typescript
interface AnalyticsProvider {
  track(event: string, properties: Record<string, unknown>): void;
  identify(sessionId: string, properties?: Record<string, unknown>): void;
  page(pageName: string, properties?: Record<string, unknown>): void;
}

class DemoAnalyticsProvider implements AnalyticsProvider {
  // Stores events in local state/array for dashboard consumption
  // Propagates to demo activity stream in real time
  // No external API calls
}

class ProductionAnalyticsProvider implements AnalyticsProvider {
  // Sends to PostHog / Mixpanel / custom endpoint
  // Batched, retried on failure
  // Respects user consent
}
```

---

## 7. Privacy Rules

- No full names tracked
- No email addresses tracked
- No phone numbers tracked
- No precise location tracked
- Session IDs are anonymous (not linked to identity)
- `queryText` from AI events: strip any accidental PII before logging
- GDPR/Indian data protection: minimal data collection principle

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
