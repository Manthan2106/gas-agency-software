# FEATURES.md
# Monty's Burger — Feature Definitions
# GRUPINV Client Project

---

## Priority Classification

```
P0_DEMO        — Must exist for GRUPINV demo
P1_CLIENT_MVP  — Required for production launch
P2_PREMIUM     — Premium tier features
P3_FUTURE      — Long-term roadmap
```

---

## CUSTOMER EXPERIENCE FEATURES

### FEAT_001 — Premium Hero Experience
**Category:** CUSTOMER EXPERIENCE
**Priority:** P0_DEMO
**User:** First-time visitor
**Business problem:** Visitors form their first impression in seconds
**User value:** Immediate appetite appeal and brand recognition
**Owner value:** Reduced bounce rate, more menu engagement
**Data required:** HOME_HERO_BURGER_01 or transparent variant, brand tagline
**Integration required:** GSAP + ScrollTrigger
**Analytics:** `hero_view`, `hero_interaction_complete`
**Demo implementation:** Burger photo (placeholder or client asset) + GSAP animation + tagline reveal
**Production implementation:** Same, with client-verified high-resolution assets
**Risk:** Asset dependency — if client photo is low quality, hero suffers
**Dependency:** CLIENT_ASSET_REQUIRED (hero burger photo)

---

### FEAT_002 — Featured Products Section
**Category:** CUSTOMER EXPERIENCE
**Priority:** P0_DEMO
**User:** Homepage visitor
**Business problem:** Visitors need to quickly understand what Monty's is famous for
**User value:** See signature products immediately without going to menu
**Owner value:** Drives menu engagement, showcases bestsellers
**Data required:** menu.json (featured items: MENU_ITEM_001, 002, 003)
**Integration required:** None
**Analytics:** `menu_item_impression`, `menu_item_view`
**Demo implementation:** 3 product cards from menu.json featured items
**Production implementation:** Same
**Risk:** Low
**Dependency:** FEAT_014 (menu data model)

---

### FEAT_003 — Brand Statement Section
**Category:** CUSTOMER EXPERIENCE
**Priority:** P0_DEMO
**User:** All visitors
**Business problem:** Brand must communicate its identity beyond just food listings
**User value:** Emotional connection with the brand
**Owner value:** Brand equity building
**Data required:** Verified brand copy from RESEARCH.md
**Integration required:** None (typography animation)
**Analytics:** None specific
**Demo implementation:** Full-width typographic section with GSAP reveal
**Production implementation:** Same
**Risk:** Low
**Dependency:** FEAT_001

---

### FEAT_004 — Smash Process / Brand Story Section
**Category:** CUSTOMER EXPERIENCE
**Priority:** P1_CLIENT_MVP
**User:** All visitors
**Business problem:** Premium positioning requires showing craft and authenticity
**User value:** Trust in quality — "I know how it's made"
**Owner value:** Premium perception justifies pricing
**Data required:** HOME_SMASH_VIDEO_01 or HOME_SMASH_PHOTO_01
**Integration required:** Video player
**Analytics:** `video_start`, `video_complete`
**Demo implementation:** Static image placeholder if video unavailable
**Production implementation:** Looping cooking reel with poster frame
**Risk:** Asset dependent
**Dependency:** CLIENT_ASSET_REQUIRED

---

### FEAT_005 — Full Interactive Menu
**Category:** CUSTOMER EXPERIENCE
**Priority:** P0_DEMO
**User:** Ready-to-order visitor
**Business problem:** Customers need a complete, organized menu experience
**User value:** Easy discovery of all products
**Owner value:** All products visible, reduces missed orders
**Data required:** menu.json (complete)
**Integration required:** None
**Analytics:** `menu_view`, `menu_category_view`, `menu_item_view`
**Demo implementation:** Complete menu from menu.json with tabs and basic filter
**Production implementation:** Same, with full photography and any additional items
**Risk:** Low — data already verified
**Dependency:** menu.json complete

---

### FEAT_006 — Menu Search
**Category:** CUSTOMER EXPERIENCE
**Priority:** P1_CLIENT_MVP
**User:** Visitor who knows what they want
**Business problem:** With a growing menu, users need quick search
**User value:** Find a specific item in seconds
**Owner value:** Fewer abandoned sessions
**Data required:** menu.json
**Integration required:** Client-side search (Fuse.js or similar)
**Analytics:** `menu_search`
**Demo implementation:** Basic fuzzy search across item names and descriptions
**Production implementation:** Same, with additional filter parameters
**Risk:** Low
**Dependency:** FEAT_005

---

### FEAT_007 — AI Menu Assistant ("Ask Monty")
**Category:** AI
**Priority:** P0_DEMO
**User:** Visitor who wants help deciding
**Business problem:** Many customers feel overwhelmed or don't know what to order
**User value:** Personalized recommendation in seconds
**Owner value:** Higher conversion, captures unknown demand signal
**Data required:** menu.json, faq.json, offers.json, brand-knowledge.json
**Integration required:** AI_SERVICE (demo: deterministic rule-based; production: LLM + RAG)
**Analytics:** `ai_open`, `ai_query`, `ai_recommendation`, `ai_recommendation_click`, `ai_unknown_question`
**Demo implementation:** Rule-based recommendation engine using menu.json structured queries
**Production implementation:** Full RAG pipeline with LLM layer (see AI_RAG_SPEC.md)
**Risk:** HIGH — hallucination risk if improperly implemented. Must use structured data only.
**Dependency:** menu.json, AI_RAG_SPEC.md

---

### FEAT_008 — Product Detail Page
**Category:** CUSTOMER EXPERIENCE
**Priority:** P0_DEMO
**User:** Visitor who wants details before ordering
**Business problem:** Customers want to see full product info before committing
**User value:** Confidence before ordering — description, image, price, dietary info
**Owner value:** Reduces order errors, builds trust
**Data required:** menu.json (individual item by slug)
**Integration required:** None
**Analytics:** `menu_item_view`, `order_intent`
**Demo implementation:** Dynamic route `/menu/[slug]` from menu.json
**Production implementation:** Same with full photography and allergen data
**Risk:** Low
**Dependency:** FEAT_005

---

### FEAT_009 — Offers / Promotions
**Category:** CUSTOMER EXPERIENCE
**Priority:** P1_CLIENT_MVP
**User:** Deal-seeking visitors
**Business problem:** Promotions drive trial and repeat visits
**User value:** Discover current deals
**Owner value:** Promotional channel for campaigns
**Data required:** offers.json (TBC_FROM_CLIENT)
**Integration required:** None
**Analytics:** `offer_view`, `offer_click`
**Demo implementation:** One clearly labeled DEMO sample offer card
**Production implementation:** Data-driven from verified offers.json
**Risk:** CRITICAL — never show fake offers as real
**Dependency:** CLIENT_CONFIRMATION_REQUIRED

---

### FEAT_010 — Locations
**Category:** CUSTOMER EXPERIENCE
**Priority:** P0_DEMO
**User:** Visitor who wants to visit or order
**Business problem:** Customers need to find Monty's
**User value:** Address, hours, map, directions
**Owner value:** Drives physical visits and orders
**Data required:** locations.json (TBC_FROM_CLIENT — address + hours)
**Integration required:** Google Maps embed
**Analytics:** `location_view`, `directions_click`
**Demo implementation:** Placeholder location card with demo address indicator
**Production implementation:** Real address + hours from client
**Risk:** Cannot be demo-complete without real address
**Dependency:** TBC_FROM_CLIENT

---

### FEAT_011 — Gallery / Social Feed
**Category:** CUSTOMER EXPERIENCE
**Priority:** P1_CLIENT_MVP
**User:** Discovery visitors, social media followers
**Business problem:** Social content builds brand desirability
**User value:** See real food and brand personality
**Owner value:** Instagram follower growth, social proof
**Data required:** GALLERY_REEL_001..003, GALLERY_PHOTO_001..003
**Integration required:** None (hosted video) or Instagram embed
**Analytics:** `video_start`, `video_complete`
**Demo implementation:** Placeholder reel cards with demo label
**Production implementation:** Real Reels from client
**Risk:** Asset dependent
**Dependency:** CLIENT_ASSET_REQUIRED

---

## CONVERSION FEATURES

### FEAT_012 — WhatsApp Prefilled Message Handoff
**Category:** CONVERSION
**Priority:** P0_DEMO
**User:** Ready-to-order visitor
**Business problem:** Ordering friction reduces conversion
**User value:** One tap to start an order — no hunting for number
**Owner value:** Qualified leads with product context arrive on WhatsApp
**Data required:** WhatsApp number (6352013759 — VERIFIED), selected product data
**Integration required:** WhatsApp API URL scheme
**Analytics:** `whatsapp_click`, `whatsapp_handoff`, `order_intent`
**Demo implementation:** `https://wa.me/916352013759?text=...` with structured message
**Production implementation:** Same, enhanced with session context
**Risk:** Low — WhatsApp URL scheme is well-documented
**Dependency:** Verified WhatsApp number

**Prefilled message format:**
```
Hi Monty's! I'd like to order:
- [Product Name] x[qty] — Rs.[price]

[Any additional items]

Total estimated: Rs.[total]

Please confirm availability and delivery details.
```

---

### FEAT_013 — Persistent WhatsApp CTA
**Category:** CONVERSION
**Priority:** P0_DEMO
**User:** All visitors
**Business problem:** Conversion opportunities are lost when CTA is buried
**User value:** Order accessible at any point
**Owner value:** Maximum WhatsApp conversion
**Data required:** None
**Integration required:** None
**Analytics:** `whatsapp_click`
**Demo implementation:** Sticky floating WhatsApp button or persistent nav CTA
**Production implementation:** Same
**Risk:** Low
**Dependency:** None

---

## MENU / DATA FEATURES

### FEAT_014 — Data-Driven Menu Architecture
**Category:** DATA
**Priority:** P0_DEMO
**User:** All users (invisible infrastructure)
**Business problem:** Hardcoded menu cannot be updated without code changes
**User value:** Always up-to-date menu information
**Owner value:** Can update menu without developer
**Data required:** menu.json
**Integration required:** None (static JSON initially)
**Analytics:** None
**Demo implementation:** All menu components driven by menu.json
**Production implementation:** CMS or database-backed API
**Risk:** Low
**Dependency:** menu.json (complete — VERIFIED_CLIENT)

---

## ANALYTICS FEATURES

### FEAT_015 — Behavioral Event Analytics
**Category:** ANALYTICS
**Priority:** P0_DEMO
**User:** Owner (via dashboard)
**Business problem:** Owner has no visibility into customer behavior
**User value:** None directly (owner benefit)
**Owner value:** Understand what customers view, click, ask, and do
**Data required:** Event schema (see ANALYTICS_EVENTS.md)
**Integration required:** Analytics service (demo: local state; production: PostHog/Segment)
**Analytics:** All events defined in ANALYTICS_EVENTS.md
**Demo implementation:** Local event store that feeds demo dashboard in real time
**Production implementation:** PostHog, Mixpanel, or custom analytics service
**Risk:** Medium — must not track personal data
**Dependency:** FEAT_019 (owner dashboard)

---

### FEAT_016 — Live Demo Event Stream
**Category:** ANALYTICS — DEMO
**Priority:** P0_DEMO
**User:** GRUPINV demo presenter
**Business problem:** Dashboard needs live cause-and-effect demonstration
**User value:** None directly
**Owner value:** During demo: visitor actions appear immediately in dashboard
**Data required:** Demo session events
**Integration required:** WebSocket or polling (demo mode)
**Analytics:** All events
**Demo implementation:** Demo customer actions propagate to `/owner-demo` activity stream in real time
**Production implementation:** Real analytics pipeline
**Risk:** Medium — requires WebSocket or real-time mechanism
**Dependency:** FEAT_015, FEAT_019

---

## OWNER INTELLIGENCE FEATURES

### FEAT_017 — Menu Performance Analytics
**Category:** OWNER INTELLIGENCE
**Priority:** P0_DEMO
**User:** Owner
**Business problem:** Owner cannot tell which products attract attention or drive orders
**User value:** N/A
**Owner value:** Know what to promote, what to improve, what to remove
**Data required:** Aggregated event data from FEAT_015
**Integration required:** Dashboard charts
**Analytics:** N/A (consumer of analytics)
**Demo implementation:** Recharts visualization from demo_data.json
**Production implementation:** Real event aggregation
**Risk:** Low (demo uses synthetic data)
**Dependency:** FEAT_015, FEAT_019

---

### FEAT_018 — AI Insights for Owner
**Category:** OWNER INTELLIGENCE
**Priority:** P0_DEMO
**User:** Owner
**Business problem:** Owner cannot see what customers are asking the AI or what's unanswered
**User value:** N/A
**Owner value:** Understand demand signals, improve menu and AI responses
**Data required:** AI conversation log, unknown query log
**Integration required:** Dashboard
**Analytics:** N/A
**Demo implementation:** Demo AI conversation summaries with synthetic data
**Production implementation:** Real conversation database
**Risk:** Low (demo uses synthetic data)
**Dependency:** FEAT_007, FEAT_019

---

### FEAT_019 — Owner Intelligence Dashboard
**Category:** OWNER INTELLIGENCE
**Priority:** P0_DEMO
**User:** Monty's owner / GRUPINV demo
**Business problem:** Owner has no central intelligence interface
**User value:** N/A
**Owner value:** Single view of all customer behavior, AI, WhatsApp, and conversion data
**Data required:** All analytics data, demo_data.json
**Integration required:** shadcn/ui, Recharts
**Analytics:** N/A
**Demo implementation:** Full dashboard at `/owner-demo` with synthetic data + live event stream
**Production implementation:** Authenticated owner area with real data
**Risk:** Low
**Dependency:** All OWNER INTELLIGENCE features

---

## AUTOMATION FEATURES

### FEAT_020 — WhatsApp Production Automation
**Category:** AUTOMATION
**Priority:** P2_PREMIUM
**User:** Monty's team
**Business problem:** Manual WhatsApp responses take time and miss customers
**Owner value:** Automated order acknowledgment, lead capture, FAQ responses
**Data required:** WhatsApp Business Platform credentials
**Integration required:** WhatsApp Business API + webhook service
**Analytics:** `whatsapp_handoff`
**Demo implementation:** NOT implemented — clearly document as P2_PREMIUM
**Production implementation:** WhatsApp Business Platform API
**Risk:** High — requires WhatsApp Business account verification
**Dependency:** P2_PREMIUM phase

---

## AI FEATURES

### FEAT_021 — Structured AI Response Contract
**Category:** AI
**Priority:** P0_DEMO
**User:** AI system (internal)
**Business problem:** AI must never invent information
**Owner value:** Customer trust, legal safety
**Data required:** menu.json, faq.json
**Integration required:** AI pipeline (see AI_RAG_SPEC.md)
**Demo implementation:** Rule-based structured query matching
**Production implementation:** Full LLM + RAG with output validation
**Risk:** CRITICAL — must never bypass
**Dependency:** AI_RAG_SPEC.md

---

### FEAT_022 — AI Unknown Question Logging
**Category:** AI + OWNER INTELLIGENCE
**Priority:** P0_DEMO
**User:** AI + Owner
**Business problem:** When AI cannot answer, that gap is a business intelligence signal
**User value:** Honest "I don't know" response
**Owner value:** Log of gaps in knowledge becomes demand signal
**Data required:** AI conversation store
**Integration required:** Dashboard AI Insights section
**Analytics:** `ai_unknown_question`
**Demo implementation:** Demo unknown question log in dashboard
**Production implementation:** Real query log with alert system
**Risk:** Low
**Dependency:** FEAT_007

---

## ADMINISTRATION FEATURES

### FEAT_023 — Demo Mode Toggle
**Category:** ADMINISTRATION
**Priority:** P0_DEMO
**User:** GRUPINV team, Monty's owner
**Business problem:** Need to cleanly separate demo from production behavior
**Owner value:** Safe demo environment that doesn't corrupt real data
**Data required:** None
**Integration required:** URL param `?demo=1` or environment variable
**Demo implementation:** `?demo=1` enables seeded synthetic data, deterministic AI, labeled metrics
**Production implementation:** Environment variable
**Risk:** Medium — must ensure demo data NEVER shows without label
**Dependency:** All demo implementations

---

### FEAT_024 — Synthetic Manager Desk
**Category:** OPERATIONS — DEMO
**Priority:** P0_DEMO
**User:** GRUPINV demo presenter / illustrative manager role
**Business problem:** Demonstrate operational oversight and order-state decisions without implying a live restaurant integration
**Owner value:** Show queue metrics, order progress, menu availability, sample-offer control, and operational activity
**Data required:** Browser-local synthetic operations state seeded with 16 illustrative orders
**Integration required:** None; same-browser storage and `BroadcastChannel` synchronization only
**Analytics:** Browser-local events including `manager_order_accepted`, `manager_order_completed`, `manager_cancel_approved`, `manager_cancel_denied`, `manager_order_priority_changed`, `menu_item_enabled`, `menu_item_disabled`, `demo_offer_enabled`, `demo_offer_disabled`, and `demo_operations_reset`
**Demo implementation:** `/manager-demo?demo=1`; order generation and actions are synthetic and do not create POS orders or take payments
**Production implementation:** Requires authenticated staff workflows and validated POS/inventory integrations; not implemented by this demo
**Risk:** High if mistaken for live operations; every order and control must remain labeled illustrative
**Dependency:** FEAT_023

---

### FEAT_025 — Synthetic Kitchen Operations Board
**Category:** OPERATIONS — DEMO
**Priority:** P0_DEMO
**User:** GRUPINV demo presenter / illustrative kitchen role
**Business problem:** Demonstrate preparation queue flow and manager/kitchen handoff
**Owner value:** See shared synthetic orders, preparation stages, workload indicators, and cancellation requests
**Data required:** Shared browser-local operations state
**Integration required:** None; synchronization is limited to same-browser tabs
**Analytics:** Browser-local `kitchen_preparation_started`, `kitchen_order_ready`, and `kitchen_cancel_requested` events
**Demo implementation:** `/kitchen-demo?demo=1`; kitchen can start preparation, mark ready, and request (not approve) cancellation
**Production implementation:** Requires a real kitchen display/POS integration; not implemented by this demo
**Risk:** High if mistaken for a live KDS or real order queue
**Dependency:** FEAT_024

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
