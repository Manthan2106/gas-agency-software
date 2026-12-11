# ASSET_MANIFEST.md
# Monty's Burger — Asset Manifest (Human-Readable)
# GRUPINV Client Project

---

## Summary

| Stat | Count |
|---|---|
| Total assets catalogued | 22 |
| P0 Required | 8 |
| P1 High Priority | 11 |
| P2 Enhancement | 3 |
| Verified from client | 5 |
| Pending from client | 17 |

---

## P0 REQUIRED Assets (Project cannot launch without these)

| ID | Asset | Status | Notes |
|---|---|---|---|
| GLOBAL_LOGO_PRIMARY | Primary Logo SVG | TBC_FROM_CLIENT | Need vector file |
| HOME_HERO_BURGER_01 | Hero Burger Photo (hi-res) | TBC_FROM_CLIENT | Double Smash promo has right energy |
| HOME_HERO_BURGER_TRANSPARENT | Hero Burger — No Background | CLIENT_ASSET_REQUIRED | For GSAP layered animation |
| HOME_FEATURED_CHICKEN_SMASH | Chicken Smash Product Photo | TBC_FROM_CLIENT | Menu card photo |
| HOME_FEATURED_DOUBLE_SMASH | Double Smash Product Photo | VERIFIED_CLIENT | Need original hi-res |
| HOME_FEATURED_PANEER_BURGER | Paneer Burger Product Photo | TBC_FROM_CLIENT | Menu card photo |
| MENU_ITEM_001_PHOTO | Chicken Smash — Menu Photo | TBC_FROM_CLIENT | 800x800px min |
| LOCATION_STORE_001 | Vadodara Map/Location | TBC_FROM_CLIENT | Need Google Maps URL + address |

---

## P1 HIGH Assets

| ID | Asset | Status | Notes |
|---|---|---|---|
| GLOBAL_LOGO_SCRIPT | Script/Cursive Logo | TBC_FROM_CLIENT | For hero overlays |
| GLOBAL_LOGO_MARK | Burger Mascot | TBC_FROM_CLIENT | AI avatar, favicon |
| GLOBAL_BRAND_PATTERN_CHECKERED | Checkered Pattern | VERIFIED_CLIENT | Recreatable in CSS |
| HOME_HERO_VIDEO_01 | Hero/Cooking Video | TBC_FROM_CLIENT | If reels exist |
| HOME_SMASH_VIDEO_01 | Smash Process Video | TBC_FROM_CLIENT | Brand story section |
| MENU_ITEM_002_PHOTO | Double Smash — Menu Photo | VERIFIED_CLIENT | Crop from promo |
| MENU_ITEM_003_PHOTO | Paneer Burger — Menu Photo | TBC_FROM_CLIENT | — |
| MENU_ITEM_006_PHOTO | Crinkle Fries — Menu Photo | VERIFIED_CLIENT | Branded box visible |
| ABOUT_STORE_01 | Store Exterior Photo | TBC_FROM_CLIENT | — |
| GALLERY_REEL_001 | Instagram Reel 001 | TBC_FROM_CLIENT | — |
| GALLERY_REEL_002 | Instagram Reel 002 | TBC_FROM_CLIENT | — |
| GALLERY_PHOTO_001 | Top Instagram Post | TBC_FROM_CLIENT | — |
| OFFER_CAMPAIGN_001 | Active Offer Banner | TBC_FROM_CLIENT | — |

---

## P2 ENHANCEMENT Assets

| ID | Asset | Status |
|---|---|---|
| ABOUT_INTERIOR_01 | Store Interior Photo | TBC_FROM_CLIENT |
| GALLERY_REEL_003 | Instagram Reel 003 | TBC_FROM_CLIENT |
| GALLERY_PHOTO_002 | Instagram Post 002 | TBC_FROM_CLIENT |

---

## Verification Status Key

| Status | Meaning |
|---|---|
| VERIFIED_CLIENT | Confirmed from client-provided materials |
| TBC_FROM_CLIENT | Must be obtained from client before use |
| CLIENT_ASSET_REQUIRED | Does not exist yet — needs to be created |
| PLACEHOLDER_REQUIRED | Demo placeholder needed during development |

---

## Assets Recreatable Without Client

The following design elements can be recreated without waiting for client:

| Element | Method |
|---|---|
| Checkered brand pattern | CSS: `repeating-conic-gradient(#000 0% 25%, #fff 0% 50%) 0 0 / 16px 16px` |
| Brand color tokens | Use estimated values from DESIGN.md (update when official hex received) |
| Checkered footer border | CSS or SVG pattern strip |
| Placeholder product cards | Dark placeholder with asset ID, correct aspect ratio |
| Logo text "MONTY'S" | Use closest matching slab serif until SVG received |

---

## Source Reference

For full asset records including: filename, orientation, aspect ratio, resolution,
crop requirements, background removal potential, animation potential, alt text,
and all other metadata — see `content-dataset.json`.

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
