# OWNER_DASHBOARD.md
# Monty's Burger — Owner Intelligence Dashboard
# GRUPINV Client Project

---

## Purpose

The owner dashboard transforms anonymous customer behavior into practical restaurant intelligence.

It answers questions an owner would actually ask:
- "Which burgers do people look at most?"
- "What are customers asking the AI?"
- "How many people click WhatsApp after seeing a product?"
- "What questions can't the AI answer?"
- "Is there a time-of-day pattern to customer interest?"

---

## Route

`/owner-demo`

**Authentication (production):** Protected route — owner credentials required
**Demo:** No authentication — freely accessible for GRUPINV demos
**DEMO DATA banner:** Permanently visible when demo data is active

---

## Design Principles

- Calm. Operational. Not emotional.
- Monty's branding present but subtle (logo, accent color)
- shadcn/ui primitives for consistency
- Recharts for data visualization
- Clean sans-serif typography (Inter or DM Sans)
- Does NOT visually compete with the public site

---

## 1. Navigation Structure (Sidebar)

```
[MONTY'S Logo — small]
[DEMO DATA badge — if active]

Navigation:
├── Overview          (default view)
├── Conversions       (funnel)
├── Menu Performance  (product analytics)
├── AI Insights       (what customers ask)
├── AI Conversations  (conversation log)
├── WhatsApp          (handoff analytics)
├── Offers            (offer performance)
├── Locations         (location analytics)
├── Activity          (real-time stream)
└── Settings          (configuration)
```

Sidebar collapses to icon-only on small screens.

---

## 2. Global Controls (Dashboard Header)

```
[Date Range Picker: Last 7 days ▾] [Refresh] [Export CSV (P2)]
```

**Date ranges available:**
- Today
- Yesterday
- Last 7 days (default)
- Last 30 days
- Custom range

**Demo mode note:** Date range in demo shows synthetic data for selected period. Data is pre-seeded in `demo_data.json`.

---

## 3. Overview Dashboard

### 3.1 KPI Cards (Top Row)

| Card | Metric | Calculation | Demo Value |
|---|---|---|---|
| Sessions | Total sessions | Count of unique sessionIds | ~847 (30 days) |
| Menu Views | Unique sessions that viewed menu | menu_view events | ~612 |
| AI Conversations | Unique sessions that opened AI | ai_open events | ~283 |
| WhatsApp Handoffs | whatsapp_handoff events | count | ~134 |
| Conversion Rate | whatsapp_handoff / sessions | % | ~15.8% |

Each card shows:
- Current period value
- vs. previous period (arrow + %)
- Sparkline mini-chart

**DEMO DATA label on each card.**

### 3.2 Sessions Over Time Chart

- Type: Area chart
- X-axis: Days
- Y-axis: Sessions count
- Period: Selected date range
- Color: Brand amber/accent

### 3.3 Conversion Funnel (Summary)

```
Sessions         847   ████████████████████ 100%
Menu Views       612   ████████████████     72.3%
Product Views    489   █████████████        57.7%
AI / CTA         283   ████████             33.4%
WhatsApp Click   178   █████                21.0%
Handoff          134   ████                 15.8%
```

Funnel visualization using Recharts FunnelChart or custom SVG bars.

### 3.4 Quick Insights Panel

Shows 3 auto-generated insights:
```
🔥 "Double Smash Burger" was the most viewed product this week.
🤖 "Spicy chicken" was the most common AI preference query.
📱 47% of WhatsApp handoffs came from AI recommendations.
```

**All labeled DEMO DATA.**
**Important:** These are synthetic demo insights. Production insights should be clearly separated from fabricated ones.

---

## 4. Conversions Dashboard

### 4.1 Full Funnel with Dropoff Rates

```
Sessions              847 visitors
      ↓ 72% continue
Menu Views            612 sessions
      ↓ 80% continue  
Product Views         489 sessions
      ↓ 58% interact
AI or CTA Click       283 sessions
      ↓ 63% continue
WhatsApp Click        178 clicks
      ↓ 75% complete
WhatsApp Handoff      134 handoffs
```

Dropoff % at each stage is the key business insight.

### 4.2 Conversion by Source

Bar chart:
```
Organic (direct)    ██████████  58%
Instagram           ████        18%
Zomato redirect     ███         12%
WhatsApp link       ██          8%
Other               █           4%
```

### 4.3 Conversion by Time of Day

Heatmap or bar chart showing WhatsApp handoffs by hour:
```
12pm–2pm   ████████████ (lunch peak)
7pm–9pm    ████████████████ (dinner peak)
```

---

## 5. Menu Performance Dashboard

### 5.1 Most Viewed Products

Horizontal bar chart:

| # | Product | Views | % of Menu Views |
|---|---|---|---|
| 1 | Double Smash Burger | 312 | 51% |
| 2 | Chicken Smash Burger | 248 | 41% |
| 3 | Paneer Burger | 178 | 29% |

### 5.2 Most AI-Recommended Products

| # | Product | AI Recommendations | Recommendation CTR |
|---|---|---|---|
| 1 | Chicken Smash Burger | 87 | 68% |
| 2 | Paneer Burger | 43 | 72% |

### 5.3 Most WhatsApp Handoffs by Product

| # | Product | Handoffs | View → Handoff Rate |
|---|---|---|---|
| 1 | Double Smash Burger | 62 | 19.9% |
| 2 | Chicken Smash Burger | 48 | 19.4% |

### 5.4 Category Performance

Pie or donut chart:
```
Burgers        ██████████████████  74%
Add Ons        ████                14%
Crinkle Fries  ████                12%
```

### 5.5 Trending Products (Time Series)

Line chart showing daily views per product over selected period.

---

## 6. AI Insights Dashboard

### 6.1 Top Customer Intents

```
PRODUCT_RECOMMENDATION    ██████████████  38%
DIETARY_QUERY             ██████          18%
SPICE_QUERY               █████           14%
PRICE_QUERY               ████            11%
PRODUCT_INFO              ████            10%
UNKNOWN                   ██              6%
LOCATION_QUERY            █               3%
```

### 6.2 Top Preference Keywords (from queries)

Word cloud or ranked list:
```
1. spicy           (47 queries)
2. chicken         (41 queries)
3. cheese          (38 queries)
4. under 300       (29 queries)
5. vegetarian      (26 queries)
6. crispy          (19 queries)
```

### 6.3 Price Ranges Requested

```
Under ₹200    ██         12%
₹200–₹300     ███████    34%
₹300–₹400     █████████  43%
₹400+         ███        11%
```

**Owner insight:** Majority of price-sensitive queries fall in ₹200–₹400 range — consistent with current menu positioning.

### 6.4 Unanswered Questions Log

Table of unknown AI queries:

| Query | Count | Date |
|---|---|---|
| "Do you have a kids meal?" | 7 | Last 7 days |
| "What shakes do you have?" | 12 | Last 7 days |
| "Do you have dairy-free options?" | 4 | Last 7 days |
| "Can I get gluten-free bun?" | 3 | Last 7 days |

**Owner value:** These are product development signals. High-frequency unknown queries suggest demand for new menu items.

### 6.5 AI Conversion Metrics

| Metric | Value |
|---|---|
| AI Opens | 283 |
| Queries Answered | 266 (94%) |
| Queries Unanswered | 17 (6%) |
| Recommendation CTR | 68% |
| AI → WhatsApp Rate | 47% |

---

## 7. AI Conversations Dashboard

Full conversation log table:

| Session | Time | Turns | Last Intent | Outcome |
|---|---|---|---|---|
| sess_abc | 2:34pm | 3 | PRODUCT_REC | WhatsApp |
| sess_xyz | 1:12pm | 1 | PRICE_QUERY | No action |

**Click any row** → opens conversation detail panel showing full message history.

Conversation detail shows:
- User messages
- AI responses
- Recommended product IDs
- Intent classifications
- Whether it converted

**Privacy:** No PII. Session IDs only.

---

## 8. WhatsApp Dashboard

### 8.1 Handoff Volume

Line chart: WhatsApp handoffs per day over selected period.

### 8.2 Top Products in WhatsApp Messages

Which products appear most in prefilled WhatsApp messages.

### 8.3 Handoff Source

Where on the site did the WhatsApp click come from:
```
Product card (menu)    ████████████  44%
AI recommendation      ████████      30%
Featured section       █████         18%
Navigation CTA         ██            8%
```

### 8.4 Time of Handoff Distribution

Bar chart by hour of day — useful for staffing.

---

## 9. Offers Dashboard

| Offer | Views | Clicks | CTR |
|---|---|---|---|
| [Offer TBC] | — | — | — |

**Note:** This section shows placeholder until real offer data is provided by client.
**Demo:** One clearly labeled synthetic offer.

---

## 10. Location Dashboard

| Metric | Value |
|---|---|
| Location page views | 87 |
| Directions clicks | 34 |
| Directions CTR | 39% |

Peak location page view times (useful for planning).

---

## 11. Activity Stream (Real-Time)

**This is the flagship demo feature.**

The activity stream shows customer events as they happen in real time.

```
LIVE ACTIVITY                              [DEMO DATA]
─────────────────────────────────────────────────────
2 seconds ago
🤖 AI Query Received
   Intent: Product Recommendation
   Preference: "spicy chicken"

Just now
👁️ Menu Item Viewed
   Double Smash Burger
   Source: AI Recommendation

Just now
📱 WhatsApp Handoff
   Product: Double Smash Burger (₹399)
   Source: AI Chat
─────────────────────────────────────────────────────
```

**Implementation:**
- Demo mode: Events from customer session propagate to activity stream via WebSocket or polling
- Real customer browsing in another tab creates events that appear here
- This creates the live cause-and-effect GRUPINV demo experience

**Activity item types:**
- `page_view` — "Page Viewed: Menu"
- `menu_item_view` — "Product Viewed: [Name]"
- `ai_open` — "AI Assistant Opened"
- `ai_query` — "AI Query: [intent] — [brief preference]"
- `ai_recommendation` — "AI Recommended: [Product Name]"
- `ai_recommendation_click` — "Recommendation Clicked: [Product Name]"
- `whatsapp_handoff` — "WhatsApp Handoff: [Products]"

**Privacy note:** Activity shows anonymous session events — no personal information.

---

## 12. Settings (Placeholder)

In demo scope: read-only display of config.

Future production settings:
- Menu item availability toggle
- Offer management
- Operating hours
- WhatsApp number management
- AI assistant toggle
- Analytics data export
- User management (multi-owner)

---

## 13. KPI Definitions & Calculations

| KPI | Definition | Formula |
|---|---|---|
| Sessions | Unique anonymous sessions | COUNT(DISTINCT sessionId) |
| Menu Views | Sessions that viewed /menu | COUNT(DISTINCT sessionId WHERE event=menu_view) |
| AI Conversations | Sessions that opened AI | COUNT(DISTINCT sessionId WHERE event=ai_open) |
| WhatsApp Handoffs | Completed wa.me redirects | COUNT(event=whatsapp_handoff) |
| Conversion Rate | Handoffs / Sessions | whatsapp_handoffs / sessions × 100 |
| AI Answer Rate | Answered queries / total | (ai_query - ai_unknown) / ai_query × 100 |
| Recommendation CTR | Rec clicks / rec shown | ai_recommendation_click / ai_recommendation × 100 |
| AI→WhatsApp Rate | AI handoffs / AI opens | ai_handoff / ai_open × 100 |

---

## 14. Demo Data Labels

Every section of the dashboard that shows synthetic data must include:

```
DEMO DATA — Illustrative data. Not actual Monty's performance.
```

Placement:
- Global banner at top of dashboard (always visible)
- Each KPI card
- Each chart
- Each table

The label must be visible without scrolling in at least one location.

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
