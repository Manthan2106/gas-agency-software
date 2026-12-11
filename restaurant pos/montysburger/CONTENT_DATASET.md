# CONTENT_DATASET.md
# Monty's Burger — Content & Media Asset Inventory
# GRUPINV Client Project

---

## Overview

This document catalogs every media asset and content item required for the Monty's Digital Growth System. It connects assets to pages, sections, products, features, and analytics events.

**Source of truth:** `content-dataset.json`

All assets use the data confidence system:
```
VERIFIED_CLIENT      — Confirmed from client-provided materials (Instagram menu images)
VERIFIED_PUBLIC      — Confirmed from reliable public sources
PUBLIC_REFERENCE_ONLY — Found publicly, needs client confirmation
TBC_FROM_CLIENT      — Must be confirmed by/obtained from client
CLIENT_ASSET_REQUIRED — Does not yet exist; client must provide
NOT_AVAILABLE        — Could not be found anywhere
PLACEHOLDER_REQUIRED — Needs placeholder during development
```

---

## Asset ID System

| Prefix | Meaning |
|---|---|
| `GLOBAL_` | Appears across all pages |
| `HOME_` | Homepage section |
| `MENU_` | Menu page or menu items |
| `ABOUT_` | About / brand story page |
| `LOCATION_` | Locations page |
| `OFFER_` | Offers / promotions |
| `GALLERY_` | Gallery / social page |
| `OWNER_` | Owner dashboard |

---

## Priority System

| Code | Meaning |
|---|---|
| `P0_REQUIRED` | Product cannot launch without this |
| `P1_HIGH` | Required for complete experience |
| `P2_ENHANCEMENT` | Improves experience significantly |
| `P3_OPTIONAL` | Nice to have, lowest priority |

---

## Section 1: Global Assets

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| GLOBAL_LOGO_PRIMARY | Primary Logo (wordmark + mark) | LOGO_VECTOR | P0_REQUIRED | TBC_FROM_CLIENT |
| GLOBAL_LOGO_SCRIPT | Script/Cursive Logo Variant | LOGO_VECTOR | P1_HIGH | TBC_FROM_CLIENT |
| GLOBAL_LOGO_MARK | Burger Mascot / Mark | LOGO_MARK | P1_HIGH | TBC_FROM_CLIENT |
| GLOBAL_BRAND_PATTERN_CHECKERED | Checkered Border Pattern | BRAND_PATTERN | P1_HIGH | VERIFIED_CLIENT (recreatable) |

**Notes:**
- Logo is visible in menu images — MONTY'S in bold slab serif with burger mascot and decorative ornament
- Checkered pattern is a consistent brand element — can be recreated in CSS/SVG
- Script variant ("Monty's" cursive) seen in promotional materials

---

## Section 2: Homepage Assets

### 2.1 Hero Section

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| HOME_HERO_BURGER_01 | Hero Burger — Hands + Moody | HERO_PHOTO | P0_REQUIRED | TBC_FROM_CLIENT |
| HOME_HERO_BURGER_TRANSPARENT | Hero Burger — No Background | HERO_PHOTO_TRANSPARENT | P0_REQUIRED | CLIENT_ASSET_REQUIRED |
| HOME_HERO_VIDEO_01 | Hero Reel / Cooking Video | HERO_VIDEO | P1_HIGH | TBC_FROM_CLIENT |

**Hero notes:**
- The Double Smash Burger Instagram promo (hands holding burger, dark moody background) has exactly the right energy
- Transparent/cutout version needed for GSAP layered animation
- Video loop from grill footage would be ideal but photography-only fallback is viable

### 2.2 Featured Products Section

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| HOME_FEATURED_CHICKEN_SMASH | Chicken Smash Burger Photo | PRODUCT_PHOTO | P0_REQUIRED | TBC_FROM_CLIENT |
| HOME_FEATURED_DOUBLE_SMASH | Double Smash Burger Photo | PRODUCT_PHOTO | P0_REQUIRED | VERIFIED_CLIENT (need hi-res) |
| HOME_FEATURED_PANEER_BURGER | Paneer Burger Photo | PRODUCT_PHOTO | P0_REQUIRED | TBC_FROM_CLIENT |

### 2.3 Smash / Process Section

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| HOME_SMASH_VIDEO_01 | Smash Process Video | PROCESS_VIDEO | P1_HIGH | TBC_FROM_CLIENT |
| HOME_SMASH_PHOTO_01 | Smash Process Photo | PROCESS_PHOTO | P1_HIGH | TBC_FROM_CLIENT |

---

## Section 3: Menu Items

### 3.1 Verified Menu Items (VERIFIED_CLIENT)

| MENU ID | Item Name | Price | Photo Status |
|---|---|---|---|
| MENU_ITEM_001 | Chicken Smash Burger | Rs.320/- | TBC_FROM_CLIENT |
| MENU_ITEM_002 | Double Smash Burger | Rs.399/- | VERIFIED_CLIENT (need hi-res) |
| MENU_ITEM_003 | Paneer Burger | Rs.299/- | TBC_FROM_CLIENT |
| MENU_ITEM_004 | Bang Bang Dip | Rs.39/- | TBC_FROM_CLIENT |
| MENU_ITEM_005 | American Cheesy Dip | Rs.39/- | TBC_FROM_CLIENT |
| MENU_ITEM_006 | Crinkle Fries — Salted (Small ~200g) | Rs.69/- | VERIFIED_CLIENT (need hi-res) |
| MENU_ITEM_007 | Crinkle Fries — Peri Peri (Small ~200g) | Rs.79/- | TBC_FROM_CLIENT |
| MENU_ITEM_008 | Crinkle Fries — Salted (Full ~400g) | Rs.139/- | TBC_FROM_CLIENT |
| MENU_ITEM_009 | Crinkle Fries — Peri Peri (Full ~400g) | Rs.159/- | TBC_FROM_CLIENT |

### 3.2 Price Note

A promotional image shows Double Smash Burger at Rs.439/- with "NOW STARTED" label.
The menu card shows Rs.399/-.
**Current verified price: Rs.399/- (from menu card)**
**Discrepancy requires client clarification.**

### 3.3 Unknown / Pending Items (TBC_FROM_CLIENT)

The following categories were not visible in provided materials:
- Beverages / Shakes / Drinks
- Combo meals
- Seasonal or limited items
- Desserts
- Breakfast / special timing items

---

## Section 4: Add-ons & Sides Photos

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| MENU_ITEM_004_PHOTO | Bang Bang Dip | ADDON_PHOTO | P2_ENHANCEMENT | TBC_FROM_CLIENT |
| MENU_ITEM_005_PHOTO | American Cheesy Dip | ADDON_PHOTO | P2_ENHANCEMENT | TBC_FROM_CLIENT |
| MENU_ITEM_006_PHOTO | Crinkle Fries (branded box) | MENU_PHOTO | P1_HIGH | VERIFIED_CLIENT (need hi-res) |

---

## Section 5: About / Brand Story

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| ABOUT_STORE_01 | Store Exterior Photo | LOCATION_PHOTO | P1_HIGH | TBC_FROM_CLIENT |
| ABOUT_INTERIOR_01 | Store Interior Photo | INTERIOR_PHOTO | P2_ENHANCEMENT | TBC_FROM_CLIENT |
| ABOUT_PROCESS_01 | Cooking / Process Photo | PROCESS_PHOTO | P1_HIGH | TBC_FROM_CLIENT |
| ABOUT_TEAM_01 | Team / Chef Photo | TEAM_PHOTO | P3_OPTIONAL | TBC_FROM_CLIENT |

---

## Section 6: Gallery / Social

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| GALLERY_REEL_001 | Instagram Reel 001 | SOCIAL_VIDEO | P1_HIGH | TBC_FROM_CLIENT |
| GALLERY_REEL_002 | Instagram Reel 002 | SOCIAL_VIDEO | P1_HIGH | TBC_FROM_CLIENT |
| GALLERY_REEL_003 | Instagram Reel 003 | SOCIAL_VIDEO | P2_ENHANCEMENT | TBC_FROM_CLIENT |
| GALLERY_PHOTO_001 | Top Instagram Post Photo 01 | SOCIAL_PHOTO | P1_HIGH | TBC_FROM_CLIENT |
| GALLERY_PHOTO_002 | Top Instagram Post Photo 02 | SOCIAL_PHOTO | P1_HIGH | TBC_FROM_CLIENT |
| GALLERY_PHOTO_003 | Top Instagram Post Photo 03 | SOCIAL_PHOTO | P2_ENHANCEMENT | TBC_FROM_CLIENT |

---

## Section 7: Locations

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| LOCATION_STORE_001 | Vadodara Location Map | MAP_EMBED | P0_REQUIRED | TBC_FROM_CLIENT |
| LOCATION_STORE_001_PHOTO | Vadodara Location Photo | LOCATION_PHOTO | P1_HIGH | TBC_FROM_CLIENT |

---

## Section 8: Offers

| ID | Title | Type | Priority | Status |
|---|---|---|---|---|
| OFFER_CAMPAIGN_001 | Current Active Offer | OFFER_BANNER | P1_HIGH | TBC_FROM_CLIENT |

---

## Section 9: Section → Asset Mapping

```json
{
  "sections": [
    {
      "sectionId": "HOME_HERO",
      "page": "/",
      "objective": "Create immediate appetite appeal and brand recognition",
      "assetIds": ["HOME_HERO_BURGER_01", "HOME_HERO_BURGER_TRANSPARENT", "HOME_HERO_VIDEO_01"],
      "primaryCTA": "Explore Menu",
      "analyticsEvents": ["hero_view", "hero_interaction_complete"],
      "demoStatus": "READY_WITH_PLACEHOLDER_ASSETS"
    },
    {
      "sectionId": "HOME_FEATURED",
      "page": "/",
      "objective": "Showcase signature products and drive menu engagement",
      "assetIds": ["HOME_FEATURED_CHICKEN_SMASH", "HOME_FEATURED_DOUBLE_SMASH", "HOME_FEATURED_PANEER_BURGER"],
      "primaryCTA": "View Full Menu",
      "analyticsEvents": ["menu_item_impression", "menu_item_view"],
      "demoStatus": "READY_WITH_PLACEHOLDER_ASSETS"
    },
    {
      "sectionId": "HOME_SMASH_PROCESS",
      "page": "/",
      "objective": "Brand storytelling — the craft behind the smash",
      "assetIds": ["HOME_SMASH_VIDEO_01", "HOME_SMASH_PHOTO_01"],
      "primaryCTA": null,
      "analyticsEvents": ["video_start", "video_complete"],
      "demoStatus": "READY_WITH_PLACEHOLDER"
    },
    {
      "sectionId": "HOME_AI_ASSISTANT",
      "page": "/",
      "objective": "AI-powered menu discovery",
      "assetIds": ["GLOBAL_LOGO_MARK"],
      "primaryCTA": "Ask Monty",
      "analyticsEvents": ["ai_open", "ai_query", "ai_recommendation"],
      "demoStatus": "REQUIRES_AI_BACKEND"
    },
    {
      "sectionId": "MENU_GRID",
      "page": "/menu",
      "objective": "Complete menu discovery and WhatsApp conversion",
      "assetIds": ["MENU_ITEM_001_PHOTO", "MENU_ITEM_002_PHOTO", "MENU_ITEM_003_PHOTO", "MENU_ITEM_004_PHOTO"],
      "primaryCTA": "Order on WhatsApp",
      "analyticsEvents": ["menu_view", "menu_category_view", "menu_item_view", "whatsapp_click"],
      "demoStatus": "READY_WITH_DATA"
    },
    {
      "sectionId": "LOCATIONS",
      "page": "/locations",
      "objective": "Drive physical visits and WhatsApp orders",
      "assetIds": ["LOCATION_STORE_001", "LOCATION_STORE_001_PHOTO"],
      "primaryCTA": "Get Directions",
      "analyticsEvents": ["location_view", "directions_click"],
      "demoStatus": "REQUIRES_CLIENT_ADDRESS"
    }
  ]
}
```

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
