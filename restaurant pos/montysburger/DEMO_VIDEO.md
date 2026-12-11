# DEMO_VIDEO.md
# Monty's Burger — Demo Video Script
# GRUPINV Showcase Document

---

## Overview

**Duration:** 75–90 seconds
**Purpose:** GRUPINV sales demo / capability showcase
**Audience:** Potential restaurant clients
**Tone:** Confident. Premium. Product-first.

**CRITICAL:** Do not imply demo metrics are real Monty's data.

---

## Video Principles

1. Let the design breathe — don't rush
2. Cursor movements should be deliberate, not frantic
3. Each section transition is a beat, not a scramble
4. The hero moment should feel cinematic
5. AI interaction should feel genuinely useful, not theatrical
6. Dashboard should feel like a revelation, not a feature list

---

## Shot-by-Shot Script

---

### SHOT 01 — COLD OPEN (00:00 – 00:04)

**Page:** `/`
**Starting state:** Homepage fully loaded, hero in view
**Screen:** Full hero — burger photo filling most of viewport, "PERFECTLY SMASHED." typography fading in
**Cursor:** None visible or barely visible
**Scroll:** None
**Feature:** Hero entrance animation
**On-screen copy:** "PERFECTLY SMASHED. DEEPLY SATISFYING."
**Narration:** [None — music only. Let the visual speak.]
**Transition:** Hold 2s on hero burger
**Data needed:** Hero burger photo (placeholder acceptable for recording)
**Recording note:** Start recording after hero animation has completed. Export at 4K if possible.

---

### SHOT 02 — HERO INTERACTION (00:04 – 00:12)

**Page:** `/`
**Screen:** Hero with burger prominent
**Cursor:** Center of screen
**Scroll:** Slow first scroll — triggers the Smash moment
**Feature:** The Smash interaction — burger briefly compresses, reforms
**On-screen copy:** Brand tagline animates
**Narration:** "A digital restaurant experience built for Monty's."
**Transition:** Scroll continues naturally into featured products
**Recording note:** Capture the smash frame cleanly — it's 400ms. Slow down recording or use screen capture at 60fps.

---

### SHOT 03 — FEATURED BURGERS (00:12 – 00:20)

**Page:** `/`
**Screen:** Featured products section — 3 burger cards visible
**Cursor:** Hover over Double Smash Burger card (hover lift animation plays)
**Scroll:** Slow scroll down
**Feature:** Product card hover animation
**On-screen copy:** Product names + prices visible (Chicken Smash ₹320, Double Smash ₹399, Paneer ₹299)
**Narration:** "Every product showcased beautifully. Real verified menu data."
**Transition:** Continue scrolling to menu section or click "View Full Menu"
**Data needed:** Product photos (3 burger photos required — placeholders acceptable)
**Recording note:** Hover should be slow and deliberate. Allow hover animation to fully complete.

---

### SHOT 04 — MENU EXPLORATION (00:20 – 00:30)

**Page:** `/menu`
**Starting state:** Menu grid loaded, "Burgers" tab active
**Screen:** Menu grid with all products, category tabs visible
**Cursor:** Click "Add Ons" tab → menu switches → Click "Crinkle Fries" tab
**Feature:** Category tab switching with animation
**On-screen copy:** Category names, item names, prices
**Narration:** "A complete, data-driven menu. Categories. Filters. Always current."
**Then:** Click the Veg filter chip — only Paneer Burger remains visible
**Narration:** "Instant dietary filtering."
**Transition:** Click on Chicken Smash Burger
**Data needed:** menu.json (complete — verified)

---

### SHOT 05 — PRODUCT DETAIL (00:30 – 00:35)

**Page:** `/menu/chicken-smash-burger`
**Screen:** Product detail page — large burger photo, description, price ₹320
**Cursor:** Hover over "Order on WhatsApp" button
**Feature:** Product detail page
**On-screen copy:** "Chicken Smash Burger — Smashed chicken patty, cheese & house sauce. ₹320"
**Narration:** [None — let product speak]
**Transition:** Navigate back to menu or use floating AI button

---

### SHOT 06 — AI ASSISTANT OPEN (00:35 – 00:45)

**Page:** `/menu` or `/`
**Starting state:** Menu visible, AI drawer closed
**Cursor:** Click "Ask Monty" floating button
**Feature:** AI chat drawer slides in
**Screen:** AI drawer open with Monty's mascot avatar + prompt: "What are you in the mood for?"
**Action:** Type: "I want something spicy and under ₹350"
**Narration:** "Ask Monty — the AI menu assistant. Helps customers decide in seconds."
**Then:** AI responds with Chicken Smash Burger recommendation card
**Narration:** "Structured recommendations from verified menu data only. Never invented."
**On-screen copy:** "Here's what I'd recommend: Chicken Smash Burger — ₹320. Smashed chicken patty, cheese & house sauce."
**Transition:** Cursor hovers over "Order" in recommendation

---

### SHOT 07 — WHATSAPP HANDOFF (00:45 – 00:55)

**Page:** AI Drawer open
**Cursor:** Click "Order" on AI recommendation card
**Feature:** Order review modal appears
**Screen:** Review panel: "Your Order — Chicken Smash Burger ×1 — ₹320 — [Continue on WhatsApp]"
**Then:** Click "Continue on WhatsApp"
**Feature:** WhatsApp opens with prefilled message
**On-screen copy (WhatsApp):** "Hi Monty's! I was chatting with your AI assistant and it recommended: • Chicken Smash Burger ×1 — ₹320"
**Narration:** "The customer arrives on WhatsApp with full order context. One tap to order."
**Transition:** Cut to owner dashboard (do not actually send the message)
**Recording note:** Show WhatsApp prefilled — do NOT send message during recording.

---

### SHOT 08 — OWNER DASHBOARD REVEAL (00:55 – 01:05)

**Page:** `/owner-demo`
**Starting state:** Dashboard loaded, Overview tab active
**Screen:** Dashboard overview — KPI cards + funnel + activity stream
**DEMO DATA banner visible prominently**
**Cursor:** No action — let dashboard settle
**Feature:** Dashboard overview
**On-screen copy:** KPI cards: "847 Sessions | 283 AI Conversations | 134 WhatsApp Handoffs | 15.8% Conversion"
**Narration:** "And here's what Monty's sees — a real-time intelligence dashboard."
**Note:** All demo data labels must be visible on screen during this shot.
**Transition:** Scroll to activity stream

---

### SHOT 09 — LIVE ACTIVITY STREAM (01:05 – 01:15)

**Page:** `/owner-demo` — Activity tab
**Starting state:** Activity stream visible
**Screen:** The activity items from the previous session appear in real time:
```
AI Query Received — "spicy and under ₹350" — Intent: Product Recommendation
AI Recommended: Chicken Smash Burger
Recommendation Clicked: Chicken Smash Burger
WhatsApp Handoff: Chicken Smash Burger (₹320)
```
**Cursor:** None — watch stream
**Feature:** Real-time event propagation — cause and effect
**Narration:** "Every customer action — browsing, asking the AI, clicking to WhatsApp — appears here in real time."
**Transition:** Click to AI Insights tab

---

### SHOT 10 — AI INSIGHTS (01:15 – 01:22)

**Page:** `/owner-demo` — AI Insights tab
**Screen:** Top intents chart + Unknown Questions table
**Cursor:** Point to "Unknown Questions" section
**On-screen copy:** "What shakes do you have? (12 queries)" and "Do you have a kids meal? (7 queries)"
**Narration:** "Questions the AI couldn't answer become product intelligence. What customers want that's not on the menu yet."
**DEMO DATA label visible**
**Transition:** Click to Menu Performance tab

---

### SHOT 11 — MENU INTELLIGENCE (01:22 – 01:30)

**Page:** `/owner-demo` — Menu Performance tab
**Screen:** Most viewed products bar chart + WhatsApp handoffs by product
**On-screen copy:** "Double Smash Burger: 312 views / 62 WhatsApp handoffs"
**Narration:** "Which products attract the most attention. Which convert to WhatsApp orders."
**DEMO DATA label visible**
**Transition:** Fade to closing frame

---

### SHOT 12 — CLOSING FRAME (01:30 – 01:38)

**Screen:** Monty's hero image with brand typography
**Or:** Static frame — MONTY'S logo + tagline + GRUPINV logo
**On-screen copy:**
```
MONTY'S
Perfectly Smashed. Deeply Satisfying.

A GRUPINV Digital Experience
```
**Narration:** "The Monty's Digital Growth System — built by GRUPINV."
**Transition:** Fade to black

---

## Recording Checklist

Before recording:

- [ ] Website is running in demo mode (`?demo=1`)
- [ ] Demo data is seeded (last 30 days of synthetic events visible in dashboard)
- [ ] Hero animation is working smoothly
- [ ] AI assistant responds to "spicy under 350" with Chicken Smash Burger
- [ ] WhatsApp URL generates correctly
- [ ] Dashboard shows all KPI cards with DEMO DATA labels
- [ ] Activity stream updates in real time when customer session is active
- [ ] All menu photos are present (no broken images)
- [ ] Browser console is clean (no visible errors)
- [ ] Browser zoom level: 100%
- [ ] Screen resolution: 1440×900 or 1920×1080
- [ ] Browser: Chrome (latest)
- [ ] No browser notifications or system alerts
- [ ] Recording software: OBS or Loom at 60fps minimum
- [ ] Cursor: Clean, no cursor customization
- [ ] Audio: Studio or voiceover recorded separately (not live)

---

## Post-Production Notes

- Add light cinematic color grade (warm amber tones matching Monty's palette)
- Background music: subtle, premium. Not fast food jingle. Think premium casual brand.
- Lower thirds for section names: "AI Menu Assistant", "Owner Dashboard", etc.
- DEMO DATA text should be clearly visible in any dashboard screenshots
- Do NOT edit out the "DEMO DATA" labels

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
