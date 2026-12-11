# ANIMATION_SPEC.md
# Monty's Burger — Animation Specification
# GRUPINV Client Project

---

## Animation Philosophy

**Pacing:** Premium. Confident. Unhurried.
**Character:** Warm. Craft. Gravity (burgers have weight).
**Goal:** Motion serves appetite appeal and navigation — not technical flex.
**Engine:** GSAP + ScrollTrigger (primary). Framer Motion (component-level). CSS transitions (micro).

**Anti-patterns:**
- No bouncy spring physics (burgers are heavy)
- No jitter or vibration effects
- No overly fast animations that feel cheap
- No animations that block content access
- No animations without purpose

---

## Easing Reference

```javascript
// Standard — most reveals, cards, text
ease: "power2.out"

// Dramatic — hero typography, section statements
ease: "power4.out"

// Subtle hover
ease: "power1.inOut"

// Slide transitions
ease: "expo.out"

// Stagger spacing — 0.05 to 0.12s per element
stagger: 0.08
```

---

## CATEGORY 1: GLOBAL MOTION

### ANIM_G01 — Navbar Scroll Color Transition
**Trigger:** Page scroll — 30px threshold
**Duration:** 400ms
**Effect:** Background: transparent → brand-primary (#5C1A2E)
**Additional:** Slight box-shadow appears
**Engine:** CSS transition + scroll event listener
**Easing:** ease-in-out
**Purpose:** Navigation awareness without jarring jump
**Desktop:** YES
**Mobile:** YES
**Fallback:** Static solid background
**Performance:** LOW RISK

---

### ANIM_G02 — Page Route Transition
**Trigger:** Navigation between pages
**Duration:** 300ms
**Effect:** Fade out current page → fade in new page
**Engine:** Framer Motion page transition
**Purpose:** Seamless navigation feel
**Desktop:** YES
**Mobile:** YES
**Fallback:** Instant transition (no Framer Motion)
**Performance:** LOW RISK

---

### ANIM_G03 — Scroll Progress Indicator (optional)
**Trigger:** Page scroll
**Duration:** Continuous
**Effect:** Thin amber line at top of page grows as user scrolls
**Engine:** CSS + scroll event
**Purpose:** Orientation aid on long pages
**Desktop:** YES
**Mobile:** SKIP — too small to read
**Fallback:** Not shown
**Performance:** LOW RISK

---

## CATEGORY 2: HERO MOTION

### ANIM_H01 — Hero Burger Entrance
**Trigger:** Page load — onMount
**Duration:** 1200ms total
**Sequence:**
```
0ms     - Burger at 0 opacity, slightly below center
200ms   - Burger fades in (opacity 0 → 1)
200–800ms - Burger rises smoothly to center position (y: 30 → 0)
800ms+  - Burger settles into continuous float
```
**Engine:** GSAP timeline
**Easing:** power3.out (entrance), then idle float
**Purpose:** Burger feels like it arrived, not like it appeared
**Desktop:** YES
**Mobile:** Shorter — 600ms entrance, no float
**Fallback:** Static burger, no animation
**Performance:** LOW RISK

---

### ANIM_H02 — Hero Burger Float (Idle)
**Trigger:** After ANIM_H01 completes
**Duration:** 3000ms per cycle, infinite
**Effect:** Burger bobs gently (y: 0 → -8px → 0)
**Engine:** GSAP, yoyo: true, repeat: -1
**Easing:** power1.inOut
**Purpose:** Burger feels alive. Subtle appetite cue.
**Desktop:** YES
**Mobile:** SKIP — battery and performance
**Fallback:** Static
**Performance:** LOW RISK

---

### ANIM_H03 — Hero Typography Reveal
**Trigger:** Page load — slight delay after burger (300ms)
**Duration:** 800ms
**Effect:** "PERFECTLY SMASHED." — words reveal left-to-right with slight upward motion
**Engine:** GSAP SplitText or word-by-word span animation
**Easing:** power4.out
**Purpose:** Typography entrance with confidence
**Desktop:** YES
**Mobile:** YES (slightly faster)
**Fallback:** Instant display
**Performance:** LOW RISK

---

### ANIM_H04 — Hero Tagline Reveal
**Trigger:** After ANIM_H03 + 200ms
**Duration:** 600ms
**Effect:** "Deeply Satisfying." slides up + fades in
**Engine:** GSAP
**Desktop:** YES
**Mobile:** YES
**Fallback:** Instant display
**Performance:** LOW RISK

---

### ANIM_H05 — Hero CTA Reveal
**Trigger:** After ANIM_H04 + 200ms
**Duration:** 500ms
**Effect:** CTA buttons fade in + slight upward slide
**Engine:** GSAP
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

### ANIM_H06 — Hero Smash Moment (Optional — "The Smash")
**Trigger:** First meaningful scroll (ScrollTrigger — 5% scroll)
**Duration:** 400ms
**Effect:**
```
Burger scaleY: 1.0 → 0.88 (slight squeeze / smash compression)
Easing: back.out(1.2) — slight overshoot on return
Then: scaleY 0.88 → 1.0 quickly (bounce back)
Optional: brief radial flash of bright color (1 frame) behind burger
```
**Engine:** GSAP ScrollTrigger
**Purpose:** The signature Monty's moment — the smash is the brand
**Desktop:** YES
**Mobile:** SKIP (scroll behavior differs, performance concern)
**Fallback:** No smash — burger just remains
**Performance:** LOW RISK
**Note:** This is a SURPRISE moment. Short. Impactful. Not repeated.

---

### ANIM_H07 — Hero Parallax Scroll
**Trigger:** Scroll — hero section
**Duration:** Continuous scroll relationship
**Effect:** Burger moves up at 60% scroll speed (parallax lag)
**Engine:** GSAP ScrollTrigger
**Easing:** none (linear scroll relationship)
**Purpose:** Depth and dimension
**Desktop:** YES
**Mobile:** SKIP
**Fallback:** Static
**Performance:** MEDIUM — test performance before shipping

---

## CATEGORY 3: SECTION TRANSITIONS

### ANIM_S01 — Section Fade-In on Enter
**Trigger:** Section enters viewport (ScrollTrigger, 15% threshold)
**Duration:** 700ms
**Effect:** Section content: opacity 0 → 1, y: 40px → 0
**Engine:** GSAP ScrollTrigger
**Easing:** power2.out
**Purpose:** Content appears naturally as user arrives
**Desktop:** YES
**Mobile:** YES
**Fallback:** Content visible immediately
**Performance:** LOW RISK

---

### ANIM_S02 — Background Color Change (Zone Transition)
**Trigger:** Specific sections enter viewport
**Duration:** 600ms
**Effect:** Page/body background color transitions between color zones
**Engine:** GSAP ScrollTrigger → CSS custom property update
**Purpose:** Visual rhythm and zone separation without hard borders
**Desktop:** YES
**Mobile:** YES (reduced zones for simplicity)
**Fallback:** Static background colors per section
**Performance:** LOW RISK

---

### ANIM_S03 — Staggered Content Reveal
**Trigger:** Section enters viewport
**Duration:** 600ms staggered
**Effect:** Multiple elements (cards, paragraphs) reveal in sequence with stagger
**Stagger:** 0.1s per element
**Engine:** GSAP ScrollTrigger + stagger
**Desktop:** YES
**Mobile:** Reduced stagger (0.05s)
**Performance:** LOW RISK

---

## CATEGORY 4: PRODUCT MOTION

### ANIM_P01 — Product Card Hover Lift
**Trigger:** Mouse hover on product card
**Duration:** 250ms in / 200ms out
**Effect:**
- Card: translateY -4px
- Card shadow: subtle increase
- Image: scale 1.0 → 1.04
**Engine:** CSS transition (hardware accelerated)
**Easing:** ease-out in / ease-in out
**Desktop:** YES
**Mobile:** SKIP (no hover on touch)
**Fallback:** No animation
**Performance:** LOW RISK

---

### ANIM_P02 — Product Image Parallax (Featured Section)
**Trigger:** Scroll through featured section
**Duration:** Continuous scroll relationship
**Effect:** Product images move at 80% scroll speed within cards
**Engine:** GSAP ScrollTrigger, each card independently
**Desktop:** YES
**Mobile:** SKIP
**Fallback:** Static images
**Performance:** MEDIUM — limit to 3 elements (featured only)

---

### ANIM_P03 — "Order" Button Hover
**Trigger:** Hover on order/CTA button
**Duration:** 200ms
**Effect:**
- Background color shift (amber darken slightly)
- Slight scale: 1.0 → 1.03
- WhatsApp icon wobble (1 cycle)
**Engine:** CSS + GSAP for icon wobble
**Desktop:** YES
**Mobile:** Tap state instead
**Performance:** LOW RISK

---

### ANIM_P04 — Product Detail Image Load
**Trigger:** Page load
**Duration:** 500ms
**Effect:** Image fades in with slight scale (1.05 → 1.0)
**Engine:** CSS transition after onLoad
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

## CATEGORY 5: TYPOGRAPHY MOTION

### ANIM_T01 — Brand Statement Reveal
**Trigger:** Section enters viewport
**Duration:** 1000ms
**Effect:** Large brand text reveals character by character or word by word
**Copy examples (from verified brand copy):**
```
"PERFECTLY SMASHED."
"DEEPLY SATISFYING."
```
**Engine:** GSAP SplitText or custom span animation
**Easing:** power4.out
**Stagger:** 0.03s per character or 0.1s per word
**Desktop:** YES
**Mobile:** Word-by-word (not character — too many for small screens)
**Fallback:** Static text
**Performance:** LOW RISK

---

### ANIM_T02 — Number Counter (Dashboard KPIs)
**Trigger:** KPI card enters viewport / data loads
**Duration:** 800ms
**Effect:** Number counts up from 0 to final value
**Engine:** GSAP or custom counter hook
**Easing:** power2.out
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

## CATEGORY 6: MENU INTERACTION

### ANIM_M01 — Category Tab Switch
**Trigger:** User clicks category tab
**Duration:** 300ms
**Effect:**
- Old category: fade out + slight right shift
- New category: fade in + from left shift
- Active tab indicator slides to new position
**Engine:** Framer Motion AnimatePresence + layoutId
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

### ANIM_M02 — Filter Chip Toggle
**Trigger:** User toggles Veg/Non-Veg filter
**Duration:** 200ms
**Effect:** Non-matching cards fade out and collapse, matching cards stay
**Engine:** Framer Motion (stagger layout animation)
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW (small menu)

---

### ANIM_M03 — Search Result Highlight
**Trigger:** Search input change
**Duration:** 150ms
**Effect:** Non-matching items fade to 30% opacity. Matching items stay full.
**Engine:** CSS transition via class toggle
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

## CATEGORY 7: MICROINTERACTIONS

### ANIM_MI01 — WhatsApp Button Pulse (Floating)
**Trigger:** After 5 seconds on page (if no WhatsApp click)
**Duration:** 600ms pulse, 2 cycles
**Effect:** Button scale 1.0 → 1.12 → 1.0, glow pulse
**Engine:** CSS animation
**Purpose:** Gentle attention draw toward conversion
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK
**Note:** Only runs once per session — don't annoy user

---

### ANIM_MI02 — AI Chat Drawer Open
**Trigger:** User clicks "Ask Monty"
**Duration:** 350ms
**Effect:** Drawer slides in from right (desktop) or up from bottom (mobile)
**Engine:** Framer Motion or CSS transform
**Easing:** expo.out
**Desktop:** Slide from right
**Mobile:** Slide from bottom
**Performance:** LOW RISK

---

### ANIM_MI03 — AI Message Appear
**Trigger:** New AI response arrives
**Duration:** 300ms
**Effect:** Message fades in + slides up from below
**Engine:** Framer Motion AnimatePresence
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

### ANIM_MI04 — AI Typing Indicator
**Trigger:** AI is processing
**Duration:** Continuous
**Effect:** Three dots bounce in sequence (standard typing indicator)
**Engine:** CSS animation
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

### ANIM_MI05 — Activity Feed Item Entry (Dashboard)
**Trigger:** New event arrives in activity stream
**Duration:** 400ms
**Effect:** New item slides in from top, pushes existing items down
**Engine:** Framer Motion AnimatePresence + layout
**Purpose:** Live demo cause-and-effect visibility
**Desktop:** YES
**Mobile:** YES
**Performance:** LOW RISK

---

## CATEGORY 8: DASHBOARD MOTION

### ANIM_D01 — Chart Data Load
**Trigger:** Dashboard panel loads / date range changes
**Duration:** 600ms
**Effect:** Chart bars/lines animate in (Recharts built-in animation)
**Engine:** Recharts internal
**Desktop:** YES
**Mobile:** YES (Recharts responsive)
**Performance:** LOW RISK

---

### ANIM_D02 — Sidebar Collapse / Expand
**Trigger:** Hamburger click on dashboard
**Duration:** 300ms
**Effect:** Sidebar width collapses to icon-only state
**Engine:** CSS transition
**Desktop:** YES
**Mobile:** Overlay drawer
**Performance:** LOW RISK

---

## CATEGORY 9: MOBILE FALLBACKS

For all complex animations, mobile fallback is:
- **Parallax:** Replace with static
- **Complex GSAP timelines:** Replace with simple fade-in
- **Hover states:** Remove entirely
- **Video:** Show poster frame with play button
- **Float animations:** Disable
- **Character-level text animation:** Reduce to word-level or instant

Mobile threshold: `window.innerWidth < 768`

---

## CATEGORY 10: REDUCED MOTION

All animations must respect `prefers-reduced-motion: reduce`.

Implementation:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

In GSAP:
```javascript
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReducedMotion) {
  // run animation
}
```

Reduced motion must:
- Never hide content
- Retain layout
- Replace with instant display or simple opacity

---

## Performance Budget

| Category | Max simultaneous animations |
|---|---|
| Hero | 3 (burger float + text reveal + bg) |
| Featured section | 3 (staggered card reveals) |
| Active menu hover | 1 |
| Dashboard | 1 chart animation at a time |
| **Total simultaneous max** | 5 |

Do not exceed 5 simultaneous GSAP tweens on any viewport.

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
