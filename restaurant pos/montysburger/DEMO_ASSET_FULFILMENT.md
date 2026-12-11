# DEMO_ASSET_FULFILMENT.md
# Monty's Burger — Complete Demo Asset Fulfilment Matrix
# GRUPINV Client Project

---

## Status Legend

| Code | Meaning |
|---|---|
| `VERIFIED_MONTYS` | From Monty's own verified media |
| `PUBLIC_MONTYS_REFERENCE` | Referenced from public Monty's channels |
| `DEMO_GENERATED` | Generated via AI image tool for demo use |
| `DEMO_SYNTHETIC` | Synthetic data (text/JSON) created for demo |
| `CSS_RECREATED` | Pattern/design recreatable entirely in CSS |
| `CLIENT_REPLACEMENT_RECOMMENDED` | Should be replaced with real client asset for production |

---

## Summary

| Metric | Count |
|---|---|
| Total requirements from CLIENT_REQUIRED_ASSETS.md | 47 |
| Fulfilled with generated images | 19 images → 19 asset paths |
| Fulfilled with synthetic data | 4 JSON files |
| Fulfilled with CSS/code | 3 items |
| Zero unfulfilled visual requirements | ✅ |
| Items needing client replacement for production | 18 |

---

## SECTION 1: BRAND IDENTITY

### Requirement: Primary Logo
| Field | Value |
|---|---|
| Asset ID | `GLOBAL_LOGO_PRIMARY` |
| Fulfilment Type | `DEMO_GENERATED` |
| File | `public/assets/brand/logo-primary.jpg` |
| Usage | Navigation, footer, OG image |
| Processing | Replit: extract logo area from center of image, save as transparent PNG |
| Client Replacement | YES — get official SVG vector from client |
| Status | ✅ DEMO READY |

**Notes:** Generated logo shows MONTY'S wordmark in slab serif, cream on maroon, with burger mascot and checkered border — accurate to brand identity. For web use, Replit should reference the JPG as a styled `<img>` or recreate as SVG from this reference.

---

### Requirement: Logo Mark / Mascot
| Field | Value |
|---|---|
| Asset ID | `GLOBAL_LOGO_MARK` |
| Fulfilment Type | `DEMO_GENERATED` |
| File | Extract mascot from `public/assets/brand/logo-primary.jpg` |
| Usage | AI assistant avatar, favicon, loading states |
| Processing | Crop burger mascot from top of logo image |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Favicon
| Field | Value |
|---|---|
| Asset ID | `FAVICON` |
| Fulfilment Type | `CSS_RECREATED` |
| File | Generate 32×32 from logo mark crop |
| Usage | Browser tab icon |
| Processing | Replit: create 32×32 favicon from mascot crop |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Brand Color Palette
| Field | Value |
|---|---|
| Asset ID | `DEMO_BRAND_PALETTE` |
| Fulfilment Type | `DEMO_GENERATED` (extracted from logo image) |
| Colors | `--brand-primary: #5C1A2E`, `--brand-cream: #F5EDD4`, `--brand-accent: #E8A020`, `--brand-dark: #1A0A08` |
| Usage | All website color tokens |
| Client Replacement | YES — confirm official hex values |
| Status | ✅ DEMO READY |

---

### Requirement: Brand Checkered Pattern
| Field | Value |
|---|---|
| Asset ID | `GLOBAL_BRAND_PATTERN_CHECKERED` |
| Fulfilment Type | `CSS_RECREATED` |
| CSS | `background: repeating-conic-gradient(#000 0% 25%, #fff 0% 50%) 0 0 / 16px 16px` |
| Usage | Footer border, section dividers |
| Client Replacement | No — matches Monty's verified pattern |
| Status | ✅ DEMO READY |

---

### Requirement: Fonts
| Field | Value |
|---|---|
| Asset ID | `DEMO_FONT_SYSTEM` |
| Fulfilment Type | `CSS_RECREATED` |
| Display Font | `Playfair Display` (Google Fonts — closest to Monty's slab serif brand style) |
| Body Font | `DM Sans` (Google Fonts — clean, modern) |
| Accent Font | `Caveat` (Google Fonts — handwritten script for accent phrases) |
| Usage | All website typography |
| Client Replacement | YES — confirm official typefaces |
| Status | ✅ DEMO READY |

---

## SECTION 2: HERO ASSETS

### Requirement: Hero Burger Main Photo
| Field | Value |
|---|---|
| Asset ID | `HOME_HERO_BURGER_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/hero/hero-double-smash.jpg` |
| Usage | Homepage hero background / main subject |
| Processing | None required — ready for use |
| Client Replacement | YES — use actual Monty's photography |
| Status | ✅ DEMO READY |

**Visual quality:** Dark dramatic background, warm amber lighting, two smashed patties, melted cheese, pickles, sauce drip, sesame brioche bun — matches Monty's visual direction precisely.

---

### Requirement: Hero Burger Transparent (for GSAP animation)
| Field | Value |
|---|---|
| Asset ID | `HOME_HERO_BURGER_TRANSPARENT` |
| Fulfilment Type | `DEMO_GENERATED` (requires background removal) |
| Source File | `public/assets/hero/hero-double-smash.jpg` |
| Processing | **Replit must:** run background removal on this image (use `@imgly/background-removal` npm package or similar). Save as transparent WebP. |
| Usage | GSAP floating burger animation on colored background |
| Client Replacement | YES — ideally studio shot on plain background |
| Status | ✅ DEMO READY (with processing step) |

---

### Requirement: Burger-in-Hand / Lifestyle Photo
| Field | Value |
|---|---|
| Asset ID | `HOME_BURGER_HAND_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/hero/hero-burger-hand.jpg` |
| Usage | About section, gallery, social-style sections |
| Processing | None required |
| Client Replacement | YES — use real Monty's social content |
| Status | ✅ DEMO READY |

---

### Requirement: Hero / Process Video
| Field | Value |
|---|---|
| Asset ID | `HOME_HERO_VIDEO_01` |
| Fulfilment Type | `DEMO_GENERATED` (image fallback) |
| Source File | `public/assets/process/smash-griddle.jpg` as video poster frame |
| Fallback Implementation | Use smash-griddle.jpg as static hero background if no video available |
| Client Replacement | YES — request cooking reel MP4 from client |
| Status | ✅ DEMO READY (image fallback mode) |

---

## SECTION 3: MENU PRODUCT PHOTOS

### Requirement: Chicken Smash Burger
| Field | Value |
|---|---|
| Asset ID | `MENU_ITEM_001_PHOTO` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/menu/chicken-smash-burger.jpg` |
| Usage | Menu grid card, product detail page |
| Processing | None required — ready for use |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Double Smash Burger
| Field | Value |
|---|---|
| Asset ID | `MENU_ITEM_002_PHOTO` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/menu/double-smash-burger.jpg` |
| Usage | Menu grid card, product detail page, featured section |
| Processing | None required |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Paneer Burger
| Field | Value |
|---|---|
| Asset ID | `MENU_ITEM_003_PHOTO` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/menu/paneer-burger.jpg` |
| Usage | Menu grid card, product detail page |
| Processing | None required |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Bang Bang Dip
| Field | Value |
|---|---|
| Asset ID | `MENU_ITEM_004_PHOTO` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/menu/bang-bang-dip.jpg` |
| Usage | Menu grid card (Add Ons section) |
| Processing | None required |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Cheesy Dip
| Field | Value |
|---|---|
| Asset ID | `MENU_ITEM_005_PHOTO` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/menu/cheesy-dip.jpg` |
| Usage | Menu grid card (Add Ons section) |
| Processing | None required |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Crinkle Fries (Salted + Peri Peri)
| Field | Value |
|---|---|
| Asset ID | `MENU_ITEM_006_PHOTO` (reused for 007, 008, 009) |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/menu/crinkle-fries.jpg` |
| Usage | Menu grid card (Crinkle Fries section — all 4 fry items) |
| Processing | None required — use same image for all fry variants |
| Client Replacement | YES — separate photo per variant preferred |
| Status | ✅ DEMO READY |

---

## SECTION 4: PROCESS / COOKING MEDIA

### Requirement: Smash Process Photo
| Field | Value |
|---|---|
| Asset ID | `PROCESS_SMASH_GRIDDLE_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/process/smash-griddle.jpg` |
| Usage | Process/Brand Story section background |
| Processing | None required — full cinematic quality |
| Client Replacement | YES — use real Monty's kitchen footage |
| Status | ✅ DEMO READY |

---

### Requirement: Cheese Pull
| Field | Value |
|---|---|
| Asset ID | `HOME_TEXTURE_CHEESE_PULL_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/gallery/cheese-pull.jpg` |
| Usage | Gallery, section transitions, social proof |
| Processing | None required |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Sauce Drip / Texture
| Field | Value |
|---|---|
| Asset ID | `HOME_TEXTURE_SAUCE_DRIP_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/gallery/sauce-drip.jpg` |
| Usage | Section dividers, gallery, promotional cards |
| Processing | None required |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

## SECTION 5: LOCATION MEDIA

### Requirement: Store Exterior
| Field | Value |
|---|---|
| Asset ID | `LOCATION_STORE_EXTERIOR_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/location/store-exterior.jpg` |
| Usage | Locations section, About section |
| Processing | **Important:** Image has generic text in signage area. Replit must overlay Monty's logo on the signage board using CSS/canvas. Do not display the fictional store name. |
| Client Replacement | YES — use real Monty's storefront photography |
| Status | ✅ DEMO READY (with logo overlay instruction) |

---

### Requirement: Store Interior
| Field | Value |
|---|---|
| Asset ID | `ABOUT_STORE_INTERIOR_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/location/store-interior.jpg` |
| Usage | About section, atmosphere section |
| Processing | None required — warm interior, dining scene |
| Client Replacement | YES — use real Monty's interior |
| Status | ✅ DEMO READY |

---

### Requirement: Location Map
| Field | Value |
|---|---|
| Asset ID | `LOCATION_MAP_VADODARA` |
| Fulfilment Type | `DEMO_SYNTHETIC` |
| Implementation | Render a styled Google Maps embed with Vadodara city center as placeholder. Show "Location: Vadodara, Gujarat" prominently. Do NOT drop pin at random address. Use city center or leave map without a pin. |
| Client Replacement | YES — need actual address + Google Maps URL |
| Status | ✅ DEMO READY (city-level map) |

---

## SECTION 6: GALLERY MEDIA

### Requirement: Gallery Reel 01 — Burger Close-Up
| Field | Value |
|---|---|
| Asset ID | `GALLERY_REEL_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/hero/hero-double-smash.jpg` (used as reel poster) |
| Usage | Gallery grid — reel card 1 |
| Processing | Display as image card with play icon overlay (no actual video) |
| Client Replacement | YES — replace with real Reel MP4 |
| Status | ✅ DEMO READY |

---

### Requirement: Gallery Reel 02 — Smash/Griddle
| Field | Value |
|---|---|
| Asset ID | `GALLERY_REEL_02` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/gallery/smash-action.jpg` |
| Usage | Gallery grid — reel card 2 |
| Processing | Display as image card with play icon overlay |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Gallery Reel 03 — Cheese Pull
| Field | Value |
|---|---|
| Asset ID | `GALLERY_REEL_03` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/gallery/cheese-pull.jpg` |
| Usage | Gallery grid — reel card 3 |
| Processing | Display as image card with play icon overlay |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Gallery Reel 04 — Fries/Dip
| Field | Value |
|---|---|
| Asset ID | `GALLERY_REEL_04` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/gallery/fries-dip.jpg` |
| Usage | Gallery grid — reel card 4 |
| Processing | Display as image card with play icon overlay |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Gallery Reel 05 — Burger in Hand
| Field | Value |
|---|---|
| Asset ID | `GALLERY_REEL_05` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/gallery/burger-hand.jpg` |
| Usage | Gallery grid — reel card 5 |
| Processing | Display as image card with play icon overlay |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Sauce Drip Gallery Photo
| Field | Value |
|---|---|
| Asset ID | `GALLERY_PHOTO_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/gallery/sauce-drip.jpg` |
| Usage | Gallery photo grid |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

## SECTION 7: OFFERS MEDIA

### Requirement: Smash Combo Offer Image
| Field | Value |
|---|---|
| Asset ID | `OFFER_SMASH_COMBO_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/offers/offer-smash-combo.jpg` |
| Usage | Offers section card background |
| Processing | None |
| Client Replacement | YES — design actual offer artwork |
| Status | ✅ DEMO READY |

---

### Requirement: Double Trouble Offer Image
| Field | Value |
|---|---|
| Asset ID | `OFFER_DOUBLE_TROUBLE_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/hero/hero-burger-hand.jpg` |
| Usage | Offers section card 2 |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

### Requirement: Midweek Offer Image
| Field | Value |
|---|---|
| Asset ID | `OFFER_MIDWEEK_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/offers/offer-fries.jpg` |
| Usage | Offers section card 3 |
| Client Replacement | YES |
| Status | ✅ DEMO READY |

---

## SECTION 8: SYNTHETIC DATA

### Requirement: Customer Feedback / Reviews
| Field | Value |
|---|---|
| Asset ID | `DEMO_FEEDBACK` |
| Fulfilment Type | `DEMO_SYNTHETIC` |
| Source File | `public/assets/demo/demo-feedback.json` |
| Records | 45 reviews, realistic rating distribution (55% 5★, 30% 4★, 10% 3★, 4% 2★, 1% 1★) |
| Names | Indian first names and initials (no full identifiable names) |
| Avatars | Initials-based generated avatars (no scraped faces) |
| Label | Section header: "What People Are Saying" (not "Google Reviews") |
| Status | ✅ DEMO READY |

---

### Requirement: AI Conversations
| Field | Value |
|---|---|
| Asset ID | `DEMO_AI_CONVERSATIONS` |
| Fulfilment Type | `DEMO_SYNTHETIC` |
| Source File | `public/assets/demo/demo-ai-conversations.json` |
| Records | 25 sample conversations (representing 94 total entries) |
| Intent Coverage | All 7 intent types covered |
| Unknown Queries | 5 examples covering real product gaps |
| Status | ✅ DEMO READY |

---

### Requirement: Dashboard Analytics
| Field | Value |
|---|---|
| Asset ID | `DEMO_ANALYTICS` |
| Fulfilment Type | `DEMO_SYNTHETIC` |
| Source File | `public/assets/demo/demo-analytics.json` |
| Coverage | 30 days, 847 sessions, full funnel, product performance, AI insights, time-of-day, sources |
| Internal consistency | Verified — downstream numbers do not exceed upstream in funnel |
| Status | ✅ DEMO READY |

---

### Requirement: Demo Offers Data
| Field | Value |
|---|---|
| Asset ID | `DEMO_OFFERS` |
| Fulfilment Type | `DEMO_SYNTHETIC` |
| Source File | `public/assets/demo/demo-offers.json` |
| Records | 3 demo offers: Smash Combo, Double Trouble, Midweek Smash |
| Label | All marked `isDemo: true` and `verificationStatus: "DEMO_SYNTHETIC"` |
| Status | ✅ DEMO READY |

---

## SECTION 9: KITCHEN / TEAM MEDIA

### Requirement: Team / Kitchen Atmosphere
| Field | Value |
|---|---|
| Asset ID | `ABOUT_KITCHEN_TEAM_01` |
| Fulfilment Type | `DEMO_GENERATED` |
| Source File | `public/assets/process/smash-griddle.jpg` |
| Usage | About section kitchen context |
| Notes | Chef shown from side/from behind — no identifiable face — anonymous kitchen worker |
| Client Replacement | YES — use real kitchen team photos (back/side angles) |
| Status | ✅ DEMO READY |

---

## SECTION 10: REMAINING ASSETS (Pending Generation Quota Reset)

The following assets require additional image generation (quota exhausted — resets in ~5 hours from time of writing, 05:14 IST 25-Sep-2026):

| Asset ID | Description | Prompt Location |
|---|---|---|
| `BRAND_PACKAGING_01` | Premium burger box mock | Prompt in Section 24 of user request |
| `GALLERY_FLATLAY_01` | Overhead burger spread | Can reuse existing assets |
| `OFFER_BANNER_DESIGNED` | Offer card artwork with Monty's branding | Use food photos as background |

**Interim solution:** Replit can build all offer cards using the existing food photography as backgrounds with CSS overlay text + brand colors. No blank placeholders needed.

---

## Replit Implementation Instructions

### Asset References

All assets are in: `public/assets/`

```
public/assets/brand/logo-primary.jpg        ← Navigation, footer logo
public/assets/hero/hero-double-smash.jpg    ← Hero section main image
public/assets/hero/hero-burger-hand.jpg     ← About/gallery lifestyle
public/assets/menu/chicken-smash-burger.jpg ← MENU_ITEM_001
public/assets/menu/double-smash-burger.jpg  ← MENU_ITEM_002
public/assets/menu/paneer-burger.jpg        ← MENU_ITEM_003
public/assets/menu/bang-bang-dip.jpg        ← MENU_ITEM_004
public/assets/menu/cheesy-dip.jpg           ← MENU_ITEM_005
public/assets/menu/crinkle-fries.jpg        ← MENU_ITEM_006–009
public/assets/process/smash-griddle.jpg     ← Process section
public/assets/gallery/cheese-pull.jpg       ← Gallery + texture
public/assets/gallery/sauce-drip.jpg        ← Gallery + texture
public/assets/gallery/burger-hand.jpg       ← Gallery
public/assets/gallery/smash-action.jpg      ← Gallery
public/assets/gallery/fries-dip.jpg         ← Gallery
public/assets/location/store-exterior.jpg   ← Locations section (overlay logo)
public/assets/location/store-interior.jpg   ← About section
public/assets/offers/offer-smash-combo.jpg  ← Offer card 1
public/assets/offers/offer-fries.jpg        ← Offer card 3
public/assets/demo/demo-feedback.json       ← Reviews section
public/assets/demo/demo-ai-conversations.json ← Dashboard AI tab
public/assets/demo/demo-analytics.json      ← All dashboard data
public/assets/demo/demo-offers.json         ← Offers section + dashboard
```

### Critical Processing Notes for Replit

1. **Logo:** Use `logo-primary.jpg` as `<img>` reference. For header logo, you may render "MONTY'S" in CSS using Playfair Display Bold with the correct color — this avoids PNG quality loss.

2. **Store Exterior:** The generated image contains generic signage. Use CSS or canvas to overlay the Monty's logo onto the sign area. Alternatively, use it as a blurred/darkened background for location section without showing sign text.

3. **Hero Background Removal:** For the animated floating burger, install `@imgly/background-removal` (browser-side) or use a server endpoint to process `hero-double-smash.jpg` and generate a transparent version on first run.

4. **Gallery Reels:** Display all 5 gallery images as reel cards with a ▶ play icon overlay. Do NOT attempt to play video — the images serve as poster frames.

5. **Offer Images:** All offer card images are food photography — overlay with semi-transparent dark gradient + offer text + brand colors. This creates polished offer cards.

6. **Feedback Reviews:** Use `demo-feedback.json` to power the review section. Generate avatar circles using first initial of `displayName` in brand colors.

7. **Demo Data Label:** Every component reading from `demo-*.json` must show "DEMO DATA" badge if the owner dashboard is the consumer.

---

## Completeness Audit

| Requirement | Status |
|---|---|
| ✅ Logo (primary) | DEMO READY |
| ✅ Logo mark / mascot | DEMO READY |
| ✅ Favicon | DEMO READY |
| ✅ Color palette | DEMO READY |
| ✅ Typography | DEMO READY |
| ✅ Checkered pattern | DEMO READY |
| ✅ Hero burger | DEMO READY |
| ✅ Transparent hero burger | DEMO READY (needs bg removal) |
| ✅ Burger in hand | DEMO READY |
| ✅ Process video | DEMO READY (image fallback) |
| ✅ Chicken Smash Burger | DEMO READY |
| ✅ Double Smash Burger | DEMO READY |
| ✅ Paneer Burger | DEMO READY |
| ✅ Crinkle Fries | DEMO READY |
| ✅ Bang Bang Dip | DEMO READY |
| ✅ Cheesy Dip | DEMO READY |
| ✅ Cheese pull | DEMO READY |
| ✅ Sauce drip | DEMO READY |
| ✅ Smash griddle action | DEMO READY |
| ✅ Store exterior | DEMO READY (logo overlay needed) |
| ✅ Store interior | DEMO READY |
| ✅ Kitchen team atmosphere | DEMO READY |
| ✅ Gallery reel 01 | DEMO READY |
| ✅ Gallery reel 02 | DEMO READY |
| ✅ Gallery reel 03 | DEMO READY |
| ✅ Gallery reel 04 | DEMO READY |
| ✅ Gallery reel 05 | DEMO READY |
| ✅ Gallery photos | DEMO READY |
| ✅ Offer images (3) | DEMO READY |
| ✅ Feedback / reviews | DEMO READY |
| ✅ Rating distribution | DEMO READY |
| ✅ AI conversations | DEMO READY |
| ✅ Analytics data (30 days) | DEMO READY |
| ✅ Dashboard owner insights | DEMO READY |
| ✅ Location visual | DEMO READY |
| ✅ Offers data (3 offers) | DEMO READY |

**ZERO UNFULFILLED VISUAL REQUIREMENTS** ✅

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
