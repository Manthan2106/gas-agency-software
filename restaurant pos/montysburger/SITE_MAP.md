# SITE_MAP.md
# Monty's Burger — Information Architecture & Site Map
# GRUPINV Client Project

---

## Route Overview

| Page ID | Route | Title | Priority |
|---|---|---|---|
| HOME | `/` | Home — Monty's Burger | P0 |
| MENU | `/menu` | Menu — Perfectly Smashed | P0 |
| MENU_ITEM | `/menu/[slug]` | [Item Name] — Monty's | P0 |
| ABOUT | `/about` | About — The Smash | P1 |
| OFFERS | `/offers` | Offers — Monty's | P1 |
| LOCATIONS | `/locations` | Find Us — Monty's | P0 |
| GALLERY | `/gallery` | Gallery — @montysindia | P1 |
| CONTACT | `/contact` | Contact — Monty's | P1 |
| OWNER_DEMO | `/owner-demo` | Monty's Intelligence Dashboard | P0 |
| MANAGER_DEMO | `/manager-demo?demo=1` | Manager Desk — Demo Operations | P0 |
| KITCHEN_DEMO | `/kitchen-demo?demo=1` | Kitchen Operations — Demo Board | P0 |

---

## Page 1: HOME (`/`)

**Objective:** Create appetite appeal, establish brand, drive menu discovery and WhatsApp conversion

**Audience:** First-time visitors, returning customers, food explorers

**Sections (in order):**

```
01  Navigation
02  Hero — "The Smash"
03  Featured / Signature Burgers
04  Brand Statement
05  The Smash Process
06  Interactive Menu Discovery (preview)
07  AI Menu Assistant entry
08  Offers / Promotions
09  Locations & Ordering
10  Social Gallery / Reels
11  Final CTA
12  Footer
```

**Content IDs:**
- GLOBAL_LOGO_PRIMARY, HOME_HERO_BURGER_01, HOME_HERO_BURGER_TRANSPARENT
- HOME_FEATURED_CHICKEN_SMASH, HOME_FEATURED_DOUBLE_SMASH, HOME_FEATURED_PANEER_BURGER
- HOME_SMASH_VIDEO_01, GALLERY_REEL_001..003
- OFFER_CAMPAIGN_001, LOCATION_STORE_001

**Primary CTA:** "Order on WhatsApp" (persistent)
**Secondary CTA:** "Explore Menu"

**Analytics Events:**
```
page_view, hero_view, hero_interaction_complete,
menu_item_impression, ai_open,
offer_view, location_view, whatsapp_click
```

**Data Dependencies:**
- menu.json (featured items)
- offers.json
- locations.json

**Demo Status:** READY (with placeholder assets)
**Production Status:** Requires verified photography + address

---

### Section Detail: HOME_HERO

```json
{
  "sectionId": "HOME_HERO",
  "page": "/",
  "objective": "Immediate appetite appeal and brand recognition",
  "contentIds": ["Monty's tagline: Perfectly Smashed. Deeply Satisfying.", "Hero CTA"],
  "assetIds": ["HOME_HERO_BURGER_01", "HOME_HERO_BURGER_TRANSPARENT"],
  "componentIds": ["HeroSection", "HeroTypography", "HeroCTA", "NavBar"],
  "featureIds": ["FEAT_001"],
  "primaryCTA": "Explore Menu",
  "secondaryCTA": "Order on WhatsApp",
  "analyticsEvents": ["hero_view", "hero_interaction_complete"],
  "dataDependencies": [],
  "backendDependencies": [],
  "demoStatus": "READY"
}
```

### Section Detail: HOME_FEATURED

```json
{
  "sectionId": "HOME_FEATURED",
  "page": "/",
  "objective": "Showcase 3 signature products, drive menu click-through",
  "contentIds": ["Chicken Smash Burger", "Double Smash Burger", "Paneer Burger"],
  "assetIds": ["HOME_FEATURED_CHICKEN_SMASH", "HOME_FEATURED_DOUBLE_SMASH", "HOME_FEATURED_PANEER_BURGER"],
  "componentIds": ["FeaturedProductCard", "ProductCarousel"],
  "featureIds": ["FEAT_002"],
  "primaryCTA": "View Full Menu",
  "analyticsEvents": ["menu_item_impression", "menu_item_view"],
  "dataDependencies": ["menu.json — featured:true items"],
  "backendDependencies": [],
  "demoStatus": "READY"
}
```

### Section Detail: HOME_AI

```json
{
  "sectionId": "HOME_AI_ASSISTANT",
  "page": "/",
  "objective": "Surface AI discovery — draw attention, invite interaction",
  "contentIds": ["AI teaser copy: Ask Monty what you should try"],
  "assetIds": ["GLOBAL_LOGO_MARK"],
  "componentIds": ["AITeaser", "AIChatDrawer"],
  "featureIds": ["FEAT_007"],
  "primaryCTA": "Ask Monty",
  "analyticsEvents": ["ai_open"],
  "dataDependencies": ["menu.json", "faq.json"],
  "backendDependencies": ["AI_SERVICE"],
  "demoStatus": "REQUIRES_DEMO_AI"
}
```

---

## Page 2: MENU (`/menu`)

**Objective:** Complete menu discovery, product selection, WhatsApp conversion

**Audience:** Ready-to-order visitors, explorers

**Sections:**
```
01  Menu Header
02  Category Tabs
03  Search + Filter Bar
04  Product Grid
05  WhatsApp Order CTA (persistent)
```

**Content IDs:** All MENU_ITEM_* records

**Category tabs:**
- Burgers
- Add Ons
- Crinkle Fries
- [Additional categories TBC_FROM_CLIENT]

**Filters:**
- Veg (shows Paneer Burger only from current menu)
- Non-Veg (shows Chicken items)

**Primary CTA:** "Order on WhatsApp" per item
**Secondary CTA:** "Ask Monty" (opens AI)

**Analytics Events:**
```
menu_view, menu_category_view, menu_search, menu_filter,
menu_item_impression, menu_item_view, menu_item_cta,
whatsapp_click, ai_open
```

**Data Dependencies:** menu.json (complete)

**Demo Status:** READY (with current verified menu data)
**Production Status:** Requires photography + any additional items from client

---

## Page 3: MENU ITEM (`/menu/[slug]`)

**Objective:** Product detail — build desire, provide information, convert

**Sections:**
```
01  Product Hero (large image)
02  Product Details (name, description, price, dietary, spice)
03  Ingredients (if provided)
04  Allergen Information (if provided, else "not available" message)
05  Related Products
06  Order CTA
```

**Primary CTA:** "Order on WhatsApp"
**Secondary CTA:** "See Full Menu"

**Analytics Events:**
```
menu_item_view, menu_item_cta, whatsapp_click, order_intent
```

**Data Dependencies:** menu.json (individual item by slug)

**Demo Status:** READY
**Production Status:** Requires full product photography per item

---

## Page 4: ABOUT (`/about`)

**Objective:** Brand storytelling — build trust, communicate craft

**Sections:**
```
01  About Hero
02  The Monty's Story (TBC_FROM_CLIENT)
03  The Smash Technique
04  Ingredients & Quality (TBC_FROM_CLIENT)
05  The Location / Dine In experience
```

**Content:** Brand story TBC_FROM_CLIENT
**Analytics Events:** `page_view`
**Demo Status:** PLACEHOLDER_REQUIRED (story content pending client)
**Production Status:** Requires brand story from client

---

## Page 5: OFFERS (`/offers`)

**Objective:** Surface current promotions, drive conversion

**Sections:**
```
01  Offers Header
02  Active Offers Grid
03  Terms Note
04  WhatsApp CTA
```

**Content:** TBC_FROM_CLIENT — No offers will be invented
**Analytics Events:** `offer_view`, `offer_click`
**Demo Status:** DEMO_ONLY (with clearly labeled sample offer)
**Production Status:** Requires verified offer data from client

---

## Page 6: LOCATIONS (`/locations`)

**Objective:** Help customers find Monty's and order

**Sections:**
```
01  Locations Header
02  Location Card (Vadodara)
    - Address (TBC_FROM_CLIENT)
    - Opening hours (TBC_FROM_CLIENT)
    - Google Maps embed
    - Get Directions CTA
    - WhatsApp Order CTA
    - Delivery platforms (Swiggy / Zomato)
```

**Primary CTA:** "Get Directions" + "Order on WhatsApp"
**Analytics Events:** `location_view`, `directions_click`, `whatsapp_click`
**Demo Status:** PLACEHOLDER_REQUIRED (address pending)
**Production Status:** Requires full address + hours from client

---

## Page 7: GALLERY (`/gallery`)

**Objective:** Social proof, brand personality, Instagram discovery

**Sections:**
```
01  Gallery Header
02  Reels Grid / Carousel
03  Photo Grid
04  Instagram Follow CTA
```

**Primary CTA:** "Follow @montysindia"
**Analytics Events:** `page_view`, `video_start`, `video_complete`
**Demo Status:** PLACEHOLDER_REQUIRED (reels pending client)
**Production Status:** Requires Instagram Reels MP4 files from client

---

## Page 8: CONTACT (`/contact`)

**Objective:** Route inquiries and order questions

**Sections:**
```
01  Contact Header
02  WhatsApp primary contact card
03  Store address + hours
04  Simple enquiry form (optional)
```

**Primary CTA:** "Chat on WhatsApp"
**Analytics Events:** `page_view`, `whatsapp_click`
**Demo Status:** READY (WhatsApp number verified)

---

## Page 9: OWNER DEMO (`/owner-demo`)

**Objective:** Restaurant intelligence dashboard for GRUPINV demos

**Sections:**
```
01  Dashboard shell (sidebar + header)
02  Overview (KPI cards)
03  Conversions (funnel)
04  Menu Performance
05  AI Insights
06  AI Conversations
07  WhatsApp Analytics
08  Offers Performance
09  Location Performance
10  Activity Stream (real-time)
11  Settings
```

**Primary audience:** Monty's owner (production) / GRUPINV demos
**Analytics Events:** None (consumer of analytics data)
**Demo Status:** READY (with demo data — clearly labeled)
**Production Status:** Requires real analytics infrastructure

**IMPORTANT:** All metrics on /owner-demo must show "DEMO DATA — Illustrative data. Not actual Monty's performance." label.

---

## Page 10: MANAGER DESK (`/manager-demo?demo=1`)

**Objective:** Demonstrate illustrative manager oversight of a synthetic order queue and demo controls.

**Sections:** Operations overview/KPIs, orders, kitchen at a glance, menu availability, sample offer control, browser-local WhatsApp handoff leads, and operations activity.

**Actions:** Generate a synthetic demo order; advance manager-controlled order statuses; change priority; directly cancel an illustrative order; approve or deny Kitchen cancellation requests; change demo menu availability; toggle a sample-only offer; change the preparation target; reset operations state.

**Data boundary:** The initial state includes 16 seeded synthetic orders. State is stored in `localStorage` and synchronized only with same-browser tabs. It is not a live POS feed, real order system, payment service, or staff interface. Availability affects the public menu and Ask Monty in the same browser. The offer switch does not publish or confirm a real offer.

**Documentation:** See `MANAGER_DESK.md` and `DEMO_DATA_SPEC.md`.

---

## Page 11: KITCHEN OPERATIONS (`/kitchen-demo?demo=1`)

**Objective:** Demonstrate the preparation queue and manager/kitchen handoff for synthetic orders.

**Sections:** Live queue with NEW/ACCEPTED, PREPARING, and READY columns; active-order/prep/load summaries; queued item totals; completed/cancelled history; optional local sound setting.

**Actions:** Start preparation for NEW/ACCEPTED orders, mark PREPARING orders ready, and submit cancellation requests with a reason. Kitchen cannot approve cancellation or mark orders completed; a manager resolves cancellation requests and completes ready orders.

**Data boundary:** Same browser-local synthetic operations state as Manager Desk; not a live KDS or kitchen hardware integration. No customer checkout, POS orders, payments, or automatic WhatsApp order creation.

**Documentation:** See `KITCHEN_OPERATIONS.md` and `DEMO_DATA_SPEC.md`.

---

## Navigation Structure

### Public Navigation
```
Logo | Home | Menu | About | Offers | Locations | Gallery | [Order on WhatsApp]
```

### Footer Navigation
```
Explore: Home / Menu / About / Gallery
Find Us: Locations / Contact
Connect: Instagram / WhatsApp
Legal: Privacy Policy / Terms
```

### Owner Dashboard Navigation (Sidebar)
```
Overview
Conversions
Menu Performance
AI Insights
AI Conversations
WhatsApp
Offers
Locations
Activity
Settings
```

---

## Future Pages (Not in Demo Scope)

| Route | Purpose | Priority |
|---|---|---|
| `/loyalty` | Loyalty program | P3_FUTURE |
| `/catering` | Catering enquiries | P3_FUTURE |
| `/events` | Events / private dining | P3_FUTURE |
| `/blog` | Brand content | P3_FUTURE |

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
