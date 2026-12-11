# IMPLEMENTATION_PHASES.md
# Monty's Burger — Build Order & Phase Plan
# GRUPINV Client Project

---

## Overview

This document defines the recommended Replit build order. Each phase builds on the previous. Do not skip phases.

**Total estimated phases:** 10
**Recommended build style:** Phase by phase, verified before proceeding

---

## PHASE 0 — Read All Documentation

**Before writing any code:**

Replit must read ALL of the following documents completely:

```
PROJECT_CONTEXT.md     — project scope, decisions, brand data
RESEARCH.md            — brand research, EMBERJACK analysis, menu data
DESIGN.md              — creative direction, color system, typography, motion language
SITE_MAP.md            — page structure, section-by-section mapping
CONTENT_DATASET.md     — asset inventory, section → asset mapping
content-dataset.json   — asset records
ASSET_MANIFEST.md      — see below (if present)
asset-manifest.json    — see below (if present)
CLIENT_REQUIRED_ASSETS.md — what's missing, what to placeholder
FEATURES.md            — feature definitions, priorities, demo vs production
COMPONENT_MAP.md       — component selection rationale and sources
ANIMATION_SPEC.md      — every animation, trigger, duration, mobile fallback
DATA_MODEL.md          — TypeScript interfaces, provider abstraction
ANALYTICS_EVENTS.md    — event catalog with schemas
OWNER_DASHBOARD.md     — dashboard IA, KPIs, charts, sections
AI_RAG_SPEC.md         — AI pipeline, intent classification, output contract
WHATSAPP_AUTOMATION.md — WhatsApp flow, message format, analytics
DEMO_DATA_SPEC.md      — demo data structure, scripted event sequence
DEMO_VIDEO.md          — demo video flow (understand what to build toward)
```

**Only after reading all documents:** proceed to Phase 1.

---

## PHASE 1 — Project Setup + Design System

**Deliverables:**
- Project initialized (React + TypeScript + Tailwind recommended)
- GSAP installed and configured
- Framer Motion installed
- shadcn/ui initialized
- Google Fonts loaded (display + body)
- CSS custom properties defined (color tokens, type scale, spacing)
- Brand pattern (checkered) created as CSS/SVG
- All TypeScript interfaces created from DATA_MODEL.md
- Folder structure established

**Quality check:**
- `npm run dev` runs without errors
- Design tokens visible in browser
- Fonts loading correctly
- TypeScript compiling

---

## PHASE 2 — Static Data + Provider Layer

**Deliverables:**
- `menu.json` in `/src/data/` (from this project's verified file)
- `faq.json` created with verified FAQs
- `offers.json` created (placeholder with demo label)
- `locations.json` created (placeholder — TBC_FROM_CLIENT)
- `brand-knowledge.json` created
- `demo_data.json` generated (30-day synthetic events from DEMO_DATA_SPEC.md)
- `DemoDataProvider` implemented
- `DemoAnalyticsProvider` implemented (local event store)
- `DemoAIProvider` implemented (rule-based, no external API)
- `DemoWhatsAppProvider` implemented
- Demo mode detection: `?demo=1` URL param

**Quality check:**
- All JSON files valid and load correctly
- `DemoDataProvider.getMenuItems()` returns 9 verified items
- Analytics events store in memory correctly
- Demo mode toggles correctly

---

## PHASE 3 — Navigation + Public Shell

**Deliverables:**
- Navigation component: transparent → solid on scroll
- Logo placeholder (use text "MONTY'S" in brand font until SVG received)
- Nav links: Home, Menu, About, Offers, Locations
- WhatsApp CTA button in nav (functional — opens WhatsApp)
- Mobile hamburger → drawer
- Footer component: logo, links, WhatsApp, social
- Checkered pattern border on footer
- Route structure: all 9 pages scaffolded (skeleton content)
- Page transition animation

**Quality check:**
- Navigation scrolls correctly (transparent → solid)
- WhatsApp button opens `wa.me/916352013759` correctly
- Mobile drawer opens and closes
- All routes accessible

---

## PHASE 4 — Hero + Homepage (except AI)

**Deliverables:**
- Hero section: burger image (placeholder) + typography + CTA
- GSAP hero entrance animation (ANIM_H01, ANIM_H02, ANIM_H03, ANIM_H04, ANIM_H05)
- Optional: smash interaction (ANIM_H06) — implement if technically clean
- Brand statement section: full-width typography + GSAP reveal
- Featured products section: 3 product cards from menu.json featured items
- Smash process section: video loop if assets available, else full-bleed image placeholder
- Offers section: placeholder with demo label
- Locations section: location card placeholder (TBC_FROM_CLIENT)
- Social gallery section: placeholder grid
- Final conversion CTA section
- WhatsApp prefill message generator implemented
- Pre-send review modal implemented

**Quality check:**
- Hero animation plays correctly on load
- Featured products show verified menu data
- All CTA buttons are functional
- WhatsApp prefill generates correct message format
- Mobile layout correct at 375px

---

## PHASE 5 — Menu Pages

**Deliverables:**
- `/menu` page: category tabs + filter chips + search + product grid
- Category tab switching with animation (ANIM_M01)
- Dietary filter working (ANIM_M02)
- Search working with fuzzy match (ANIM_M03)
- Product grid: all 9 menu items from menu.json
- Product cards with hover animation (ANIM_P01)
- Veg indicator on Paneer Burger
- `/menu/[slug]` dynamic product detail page
- Product detail: image, name, description, price, dietary, allergen note ("not available")
- Related products section
- All analytics events: `menu_view`, `menu_category_view`, `menu_search`, `menu_filter`, `menu_item_impression`, `menu_item_view`, `menu_item_cta`

**Quality check:**
- All 9 menu items display correctly
- Prices match menu.json exactly
- Veg filter shows only Paneer Burger
- Search returns correct results
- Product detail pages render for all slugs
- Analytics events fire correctly (check local event store)
- Mobile layout correct

---

## PHASE 6 — AI Menu Assistant

**Deliverables:**
- AI chat drawer component (AI-001)
- Monty's mascot avatar (placeholder if no SVG)
- Chat UI: message list + typing indicator + input
- `DemoAIProvider` wired to UI
- Intent classification (rule-based for demo)
- Structured menu query (menu.json filtering)
- FAQ retrieval (faq.json matching)
- Demo response templates
- AI recommendation card inline in chat
- "Order" from AI recommendation → WhatsApp handoff
- All analytics events: `ai_open`, `ai_query`, `ai_recommendation`, `ai_recommendation_click`, `ai_unknown_question`, `ai_handoff`
- Unknown question handling: honest response + log event
- Allergen question handling: redirect to WhatsApp

**Test scenarios (all must work):**
- "What should I try first?" → Chicken Smash Burger recommendation
- "I want vegetarian" → Paneer Burger
- "Something under 300" → Paneer Burger (₹299)
- "I want chicken" → Chicken Smash + Double Smash
- "Do you have milkshakes?" → honest unknown + log event
- "Do you deliver?" → FAQ response (WhatsApp)
- "Allergen info?" → redirect to WhatsApp + no invented info

---

## PHASE 7 — Analytics Event Wiring

**Deliverables:**
- All `DemoAnalyticsProvider.track()` calls wired throughout app
- Every event in ANALYTICS_EVENTS.md implemented at correct trigger point
- Events from Phase 3–6 verified

**Event checklist (must all fire correctly):**
```
page_view
hero_view
hero_interaction_complete
menu_view
menu_category_view
menu_search
menu_filter
menu_item_impression
menu_item_view
menu_item_cta
ai_open
ai_query
ai_recommendation
ai_recommendation_click
ai_unknown_question
ai_handoff
whatsapp_click
whatsapp_handoff
order_intent
offer_view
location_view
directions_click
video_start
video_complete
```

**Quality check:** Open browser console, perform each action, verify correct event fires.

---

## PHASE 8 — Owner Dashboard

**Deliverables:**
- Dashboard shell: shadcn/ui sidebar + header + content area
- DEMO DATA banner (always visible in demo mode)
- Date range picker
- Overview tab: KPI cards + area chart + funnel summary + quick insights
- Conversions tab: full funnel + source breakdown + time-of-day chart
- Menu Performance tab: most viewed + AI recommended + handoffs by product
- AI Insights tab: intent distribution + preference keywords + unanswered questions table
- AI Conversations tab: conversation log table + conversation detail drawer
- WhatsApp tab: handoff volume + source breakdown
- Offers tab: placeholder (TBC_FROM_CLIENT)
- Locations tab: location performance (TBC_FROM_CLIENT)
- **Activity tab:** Real-time activity stream — customer events from current demo session appear live

**Real-time mechanism:**
- DemoAnalyticsProvider stores events in shared state (Zustand or Context)
- Activity stream subscribes to this state
- New events from customer session appear within 1-2 seconds on dashboard
- This requires either same-window state sharing or WebSocket

**Quality check:**
- All tabs navigate correctly
- All charts render with demo data
- KPI numbers match DEMO_DATA_SPEC.md totals
- Activity stream updates when customer events fire
- DEMO DATA label visible on all metrics
- Dashboard is fully responsive

---

## PHASE 9 — Secondary Pages + Polish

**Deliverables:**
- `/about` page (placeholder copy, placeholder images — note TBC_FROM_CLIENT)
- `/offers` page (demo offer with clear DEMO label)
- `/locations` page (placeholder card — TBC_FROM_CLIENT address)
- `/gallery` page (placeholder reel grid — TBC_FROM_CLIENT)
- `/contact` page (WhatsApp + location info)
- Scroll-to-section behaviors on homepage
- All section reveals working (ANIM_S01, ANIM_S02, ANIM_S03)
- Brand marquee between sections (if selected)
- WhatsApp floating button with pulse animation (ANIM_MI01)
- Reduced motion support (`prefers-reduced-motion`)
- Keyboard navigation tested
- Focus states visible on all interactive elements
- alt text on all images

---

## PHASE 10 — QA + Demo Preparation

**Full QA Checklist:**

### Routes
- [ ] All 9 routes load without error
- [ ] Dynamic route `/menu/[slug]` works for all 9 menu items
- [ ] 404 page exists for invalid routes

### Menu
- [ ] All 9 items display correctly
- [ ] All prices match menu.json (never invented)
- [ ] Category tabs switch correctly
- [ ] Dietary filter shows only Paneer Burger (veg)
- [ ] Search returns correct results
- [ ] No hardcoded menu content

### AI
- [ ] All 7 test scenarios pass (Phase 6 list)
- [ ] No invented products, prices, or allergens
- [ ] Unknown question handled gracefully
- [ ] Allergen request redirects to WhatsApp

### WhatsApp
- [ ] wa.me URL opens correctly for every entry point
- [ ] Prefilled message is accurate (correct product, price from menu.json)
- [ ] Pre-send review modal shows correctly
- [ ] All analytics events fire on WhatsApp actions

### Dashboard
- [ ] All tabs render
- [ ] All KPI values match DEMO_DATA_SPEC.md
- [ ] Activity stream updates live during demo
- [ ] DEMO DATA label visible on all metrics
- [ ] Date range picker changes data correctly

### Demo Event Loop
- [ ] Complete scripted sequence from DEMO_VIDEO.md executes without error
- [ ] All events appear in dashboard activity stream within 2 seconds

### Responsive
- [ ] 375px (small mobile) — no overflow
- [ ] 768px (tablet)
- [ ] 1280px (desktop)
- [ ] 1440px+ (wide)

### Performance
- [ ] Homepage loads in < 3s on 4G simulation
- [ ] No console errors
- [ ] No broken image requests
- [ ] Video has poster frame

### Accessibility
- [ ] Keyboard navigation works (Tab through all interactive elements)
- [ ] Focus states visible
- [ ] All images have alt text
- [ ] One `<h1>` per page

### Data integrity
- [ ] No invented Monty's information anywhere
- [ ] No fake allergen data
- [ ] No invented prices
- [ ] All "TBC" fields show appropriate placeholder, not fabricated data

**Complete all QA before declaring project done.**

---

## Dependencies Map

```
Phase 0 (docs) → Phase 1 (setup)
Phase 1 (setup) → Phase 2 (data layer)
Phase 2 (data) → Phase 3 (shell)
Phase 3 (shell) → Phase 4 (homepage)
Phase 4 (homepage) → Phase 5 (menu)
Phase 5 (menu) + Phase 2 (data) → Phase 6 (AI)
Phase 4 + Phase 5 + Phase 6 → Phase 7 (analytics)
Phase 7 (analytics) → Phase 8 (dashboard)
Phase 4 + Phase 5 → Phase 9 (secondary pages)
All phases → Phase 10 (QA)
```

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
