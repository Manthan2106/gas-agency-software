# COMPONENT_MAP.md
# Monty's Burger — Component Selection & Reference Map
# GRUPINV Client Project

---

## Component Selection Criteria

Before any component is selected, ask:
1. Does this improve appetite appeal?
2. Does this improve navigation?
3. Does this improve understanding?
4. Does this improve conversion?
5. Does this improve perceived quality?

If the answer to all 5 is no — do not use it.

---

## Component Record Schema

Each component below includes:
- `source` — where to find it
- `purpose` — why it's selected
- `adaptation_required` — what must change for Monty's
- `performance_risk` — LOW / MEDIUM / HIGH
- `mobile_behavior` — how it performs on mobile
- `selected` — YES / CANDIDATE / SKIP

---

## PUBLIC WEBSITE COMPONENTS

### NAV-001 — Navigation Bar
**Component:** Custom sticky navigation
**Source:** Custom implementation
**Purpose:** Brand-consistent persistent navigation with scroll behavior
**Key behaviors:**
- Transparent at top (shows hero behind it)
- Transitions to solid brand-primary on scroll (20-30px threshold)
- Logo left, links center/right
- WhatsApp CTA button always visible (amber/green)
- Mobile: slide-out drawer
**Adaptation required:** Monty's colors, logo, link structure
**Performance risk:** LOW
**Mobile behavior:** Hamburger → full-screen overlay drawer
**License:** N/A (custom)
**Selected:** YES

---

### HERO-001 — Hero Section
**Component:** Custom GSAP hero
**Source:** GSAP ScrollTrigger custom implementation
**Purpose:** The signature first impression — burger + typography + scroll interaction
**Key behaviors:**
- Burger image with subtle floating/parallax
- Large typography reveal on load
- Optional: slight smash animation on first scroll interaction
- Natural handoff to featured section
**Inspiration:** EMBERJACK hero confidence + Monty's brand identity
**Libraries:** GSAP, ScrollTrigger
**Adaptation required:** Monty's assets, maroon color, tagline copy
**Performance risk:** MEDIUM (manage animation complexity)
**Mobile behavior:** Simplified — no parallax, fade reveal only
**Selected:** YES

---

### TYPE-001 — Kinetic Typography Reveal
**Component:** Character-by-character or word-by-word reveal
**Source:** GSAP SplitText or React Bits text animation
**Purpose:** Hero tagline reveal, brand statement section
**Key behaviors:** Words/chars animate in with stagger
**Adaptation required:** Monty's font, color, easing
**Performance risk:** LOW
**Mobile behavior:** Faster stagger, fewer chars
**License:** GSAP SplitText (GSAP Business for commercial) or React Bits (MIT)
**Selected:** YES — use for hero tagline + brand statement

---

### TYPE-002 — Scrolling Marquee
**Component:** Magic UI Marquee or custom CSS marquee
**Source:** `magicui.design/docs/marquee`
**Purpose:** Brand voice ticker — repeating brand copy phrases
**Content (VERIFIED_CLIENT):** 
```
"Perfectly Smashed. Deeply Satisfying." 
"Good Burgers Happier Days"
"Smashed with love"
"Fries Hit Different"
```
**Adaptation required:** Monty's copy, maroon/cream colors, separator icons (bullet or burger icon)
**Performance risk:** LOW
**Mobile behavior:** Works well — natural scroll
**License:** MIT
**Selected:** CANDIDATE — use between sections for brand voice rhythm

---

### CARD-001 — Featured Product Card
**Component:** Custom product card
**Source:** Custom implementation
**Purpose:** Display featured/menu items with appetite appeal
**Key behaviors:**
- Product image (square or portrait crop)
- Product name (bold, cream on dark)
- Short description (muted)
- Price (amber/accent color)
- "Order" button or CTA
- Hover: gentle image scale (1.0 → 1.05) + slight card lift
**Adaptation required:** Full Monty's design — dark surface, cream text, amber price
**Performance risk:** LOW
**Mobile behavior:** Swipeable horizontal scroll on mobile
**Selected:** YES

---

### CARD-002 — Menu Grid Card
**Component:** Custom compact menu card
**Source:** Custom implementation
**Purpose:** Denser menu grid display (4 per row desktop, 2 tablet, 1 mobile)
**Key behaviors:**
- Square image
- Name + price
- Dietary indicator (green dot for veg)
- Order CTA
- Hover: subtle reveal of description
**Performance risk:** LOW
**Mobile behavior:** 1 per row, full width
**Selected:** YES

---

### CAROUSEL-001 — Featured Product Carousel
**Component:** Custom horizontal scroll or GSAP-pinned horizontal
**Source:** GSAP ScrollTrigger horizontal scroll or Embla Carousel
**Purpose:** Featured products on homepage — horizontal scroll experience
**Adaptation required:** Monty's cards, brand colors
**Performance risk:** MEDIUM (GSAP pinned) / LOW (Embla)
**Mobile behavior:** Native swipe scroll
**License:** Embla (MIT)
**Selected:** CANDIDATE — evaluate during implementation

---

### REVEAL-001 — Image Reveal (Masked)
**Component:** GSAP clip-path reveal
**Source:** GSAP custom implementation
**Purpose:** Section images that reveal on scroll (clip-path from bottom → full)
**Inspiration:** EMBERJACK section transitions
**Adaptation required:** Monty's content
**Performance risk:** LOW
**Mobile behavior:** Simplified fade reveal
**Selected:** YES — use for process section + gallery

---

### VIDEO-001 — Video Section
**Component:** Custom fullscreen video player
**Source:** Custom implementation
**Purpose:** Smash process section video
**Key behaviors:**
- Autoplay muted on load into viewport
- Poster frame always shown until can-play
- Pause when out of viewport
- No controls by default (ambient), optional play/pause
**Adaptation required:** Monty's video, brand overlay text
**Performance risk:** MEDIUM (file size management critical)
**Mobile behavior:** Poster frame fallback on slow connections, tap to play
**Selected:** YES — if video assets available

---

### MENU-001 — Category Tab Bar
**Component:** Custom animated tab bar
**Source:** shadcn/ui Tabs as base, custom styling
**Purpose:** Burger / Add Ons / Crinkle Fries category navigation
**Adaptation required:** Monty's colors, checkered underline or amber indicator
**Performance risk:** LOW
**Mobile behavior:** Horizontally scrollable tabs
**License:** MIT (shadcn)
**Selected:** YES

---

### MENU-002 — Dietary Filter Chips
**Component:** Toggle chip filters
**Source:** Custom implementation
**Purpose:** Veg / Non-Veg filter on menu
**Adaptation required:** Green dot for veg (Indian restaurant standard), simple toggle
**Performance risk:** LOW
**Mobile behavior:** Works on touch
**Selected:** YES

---

### SEARCH-001 — Menu Search
**Component:** shadcn/ui Command or simple input
**Source:** `ui.shadcn.com/docs/components/command`
**Purpose:** Quick product search in menu
**Key behaviors:** Fuzzy search with Fuse.js, results appear below input
**Adaptation required:** Monty's dark styling
**Performance risk:** LOW
**Mobile behavior:** Touch keyboard friendly
**License:** MIT
**Selected:** YES

---

### CTA-001 — WhatsApp Order Button
**Component:** Custom button
**Source:** Custom implementation
**Purpose:** Primary conversion action — open WhatsApp with prefilled order
**Variants:**
- Large: "Order on WhatsApp" (green, with WhatsApp icon)
- Floating: Sticky bottom-right circle with WhatsApp icon
- Nav: Small pill in navigation
**Adaptation required:** WhatsApp green (#25D366), Monty's font
**Performance risk:** LOW
**Mobile behavior:** Full-width on mobile
**Selected:** YES — P0

---

### AI-001 — AI Chat Drawer
**Component:** shadcn/ui Sheet (side drawer) or Dialog
**Source:** `ui.shadcn.com/docs/components/sheet`
**Purpose:** AI assistant slides in without leaving the page
**Key behaviors:**
- Slides from right on desktop
- Full-screen sheet on mobile
- Burger mascot avatar at top
- Chat messages list (scrollable)
- Input at bottom
- Recommendation cards inline in chat
**Adaptation required:** Monty's dark styling, mascot avatar, brand copy
**Performance risk:** LOW
**Mobile behavior:** Full-screen overlay
**License:** MIT
**Selected:** YES

---

### AI-002 — AI Recommendation Card (inline)
**Component:** Custom compact card inside AI chat
**Source:** Custom implementation
**Purpose:** Show product recommendation from AI within chat flow
**Key behaviors:** Mini product card (image + name + price + "View" + "Order")
**Adaptation required:** Matches Monty's product card style
**Performance risk:** LOW
**Selected:** YES

---

### OFFER-001 — Offer Card
**Component:** Custom card
**Source:** Custom implementation
**Purpose:** Display promotions in offers section
**Key behaviors:** Amber accent, expiry date, CTA
**Adaptation required:** Monty's colors, clear "DEMO" label if synthetic
**Performance risk:** LOW
**Selected:** YES

---

### LOCATION-001 — Location Card
**Component:** Custom card
**Source:** Custom implementation
**Purpose:** Display store location details
**Key behaviors:** Address, hours, map link, WhatsApp CTA
**Adaptation required:** Monty's brand
**Performance risk:** LOW
**Selected:** YES

---

### GALLERY-001 — Social Reel Grid
**Component:** Custom grid with video hover preview
**Source:** Custom implementation
**Purpose:** Display Instagram Reels in a grid
**Key behaviors:** Poster frame by default, hover/tap plays muted preview
**Performance risk:** MEDIUM (multiple videos — lazy load critical)
**Mobile behavior:** Tap to play
**Selected:** YES

---

### MARQUEE-001 — Brand Separator Marquee
**Component:** Magic UI Marquee
**Source:** `magicui.design/docs/marquee`
**Purpose:** Between sections — rolling brand copy
**Content:** Verified brand phrases separated by bullet/burger icons
**Adaptation required:** Monty's colors and copy
**Performance risk:** LOW
**License:** MIT
**Selected:** CANDIDATE

---

## OWNER DASHBOARD COMPONENTS

### DASH-001 — Dashboard Shell
**Component:** shadcn/ui sidebar layout
**Source:** `ui.shadcn.com/docs/components/sidebar`
**Purpose:** App shell with collapsible sidebar navigation
**Adaptation required:** Monty's subtle branding, DEMO DATA banner
**Performance risk:** LOW
**License:** MIT
**Selected:** YES

---

### DASH-002 — KPI Cards
**Component:** Custom stat cards
**Source:** Custom or shadcn/ui Card
**Purpose:** Top-line metrics (Sessions, AI Queries, WhatsApp Clicks, Conversions)
**Key behaviors:** Number + trend arrow + period comparison
**DEMO label:** Required on all metrics
**Performance risk:** LOW
**License:** MIT
**Selected:** YES

---

### DASH-003 — Time Series Chart
**Component:** Recharts LineChart or AreaChart
**Source:** `recharts.github.io/en-US/`
**Purpose:** Sessions over time, AI queries over time
**Adaptation required:** Monty's color scheme for chart lines
**DEMO label:** Required
**Performance risk:** LOW
**License:** MIT
**Selected:** YES

---

### DASH-004 — Bar Chart (Menu Performance)
**Component:** Recharts BarChart
**Source:** `recharts.github.io/en-US/`
**Purpose:** Most viewed products, most AI-recommended products
**Adaptation required:** Monty's amber/cream color for bars
**DEMO label:** Required
**Performance risk:** LOW
**Selected:** YES

---

### DASH-005 — Conversion Funnel
**Component:** Recharts FunnelChart or custom SVG
**Source:** Custom implementation or Recharts
**Purpose:** Visit → Menu → Product → AI → WhatsApp → Order funnel
**Adaptation required:** Monty's colors, stage labels
**DEMO label:** Required
**Performance risk:** LOW
**Selected:** YES

---

### DASH-006 — Activity Feed
**Component:** Custom animated list
**Source:** Custom implementation or Magic UI AnimatedList
**Purpose:** Real-time stream of customer events during demo
**Key behaviors:** New event slides in from top, timestamps, event type + detail
**DEMO label:** Required
**Performance risk:** LOW
**Selected:** YES — THIS IS THE FLAGSHIP DEMO FEATURE

---

### DASH-007 — Data Table
**Component:** shadcn/ui Table
**Source:** `ui.shadcn.com/docs/components/table`
**Purpose:** AI conversations log, product performance table
**Adaptation required:** Monty's color scheme
**Performance risk:** LOW
**License:** MIT
**Selected:** YES

---

### DASH-008 — Date Range Picker
**Component:** shadcn/ui Date Range Picker
**Source:** `ui.shadcn.com/docs/components/calendar`
**Purpose:** Filter dashboard data by date range
**Adaptation required:** Monty's colors
**Performance risk:** LOW
**License:** MIT
**Selected:** YES

---

### DASH-009 — Skeleton Loaders
**Component:** shadcn/ui Skeleton
**Source:** `ui.shadcn.com/docs/components/skeleton`
**Purpose:** Loading states for all dashboard panels
**Performance risk:** LOW
**Selected:** YES

---

### DASH-010 — Empty State
**Component:** Custom empty state component
**Source:** Custom
**Purpose:** When no data exists for a metric
**Key behaviors:** Icon + message + action CTA
**DEMO:** Should never appear in demo mode (demo data fills all panels)
**Selected:** YES

---

## GLOBAL UTILITY COMPONENTS

### UTIL-001 — DEMO DATA Banner
**Component:** Custom top banner
**Source:** Custom
**Purpose:** Always-visible DEMO DATA label on /owner-demo
**Content:** "DEMO DATA — Illustrative data. Not actual Monty's performance."
**Dismissible:** No — always visible in demo mode
**Selected:** YES — P0 requirement

---

### UTIL-002 — Toast Notifications
**Component:** shadcn/ui Sonner (Toast)
**Source:** `ui.shadcn.com/docs/components/toast`
**Purpose:** Success/error feedback for user actions (WhatsApp open, AI error)
**Performance risk:** LOW
**Selected:** YES

---

### UTIL-003 — Accessible Dialog
**Component:** shadcn/ui Dialog
**Source:** `ui.shadcn.com/docs/components/dialog`
**Purpose:** Product detail modal (if not using separate page route)
**Performance risk:** LOW
**Selected:** CANDIDATE

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
