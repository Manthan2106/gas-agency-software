# DESIGN.md
# Monty's Burger — Creative Direction & Design System
# GRUPINV Client Project

---

## Design Philosophy

The Monty's website should feel like:

> **A burger advertisement that became interactive and useful.**

The visitor's emotional journey:
1. "That food looks incredible."
2. "This website is actually fun to explore."
3. "It can help me decide what I want."
4. "I can immediately continue toward ordering."

For the owner:
> "The website is also telling me what customers are interested in."

---

## Primary Reference — EMBERJACK

**URL:** `tasty-spinach-226445.framer.app/`

EMBERJACK defines the benchmark for:
- Product-first confidence
- Oversized editorial typography
- Commercial food photography presentation
- Premium motion language
- Scroll-driven narrative
- CMS-driven menu systems

**Critical instruction for Replit:**
Do NOT clone EMBERJACK. Extract its principles and reinterpret them entirely around Monty's brand identity, colors, photography, and voice.

---

## EMBERJACK Principles → Monty's Interpretation

| EMBERJACK Principle | Monty's Version |
|---|---|
| Product dominates first viewport | Monty's Double Smash Burger fills the hero |
| Oversized display typography | MONTY'S in huge slab serif. Tagline in bold. |
| Dark, dramatic food photography | Monty's actual moody amber-lit photography |
| Custom interactive cursor | Optional: subtle branded interaction |
| 60fps smooth animation | GSAP ScrollTrigger — buttery parallax + reveals |
| CMS-driven menu | menu.json data-driven React components |
| Dietary filter system | Veg / Non-Veg filter |
| Order flow | WhatsApp prefilled message |
| High contrast editorial | Monty's maroon + cream palette |
| Section color changes on scroll | Background shifts from maroon to dark to cream |

---

## Brand Identity

### Brand Name
**MONTY'S**

### Full Tagline (VERIFIED_CLIENT)
**"Perfectly Smashed. Deeply Satisfying."**

### Brand Voice (all VERIFIED_CLIENT)
- Short. Punchy. Warm.
- Never corporate. Never clinical.
- Casual confidence.
- Craft without pretension.
- Examples: "Good Burgers Happier Days" / "Smashed with love" / "Fries Hit Different"

---

## Color System

> **Important:** Hex values below are estimated from client menu images. Official values TBC_FROM_CLIENT. Replit must update tokens once official brand colors are received.

### Primary Palette

```css
/* Brand Colors — Estimates pending client confirmation */
--color-brand-primary:    #5C1A2E;  /* Deep maroon / dark wine red */
--color-brand-secondary:  #F5EDD4;  /* Warm cream / off-white */
--color-brand-accent:     #E8A020;  /* Amber / warm gold */
--color-brand-dark:       #1A0A08;  /* Near-black photography bg */
--color-brand-black:      #0D0505;  /* True dark */
```

### Extended Palette

```css
--color-surface-dark:     #2A0E18;  /* Slightly lifted maroon for cards */
--color-surface-card:     #3D1425;  /* Menu card backgrounds */
--color-text-primary:     #F5EDD4;  /* Cream on dark */
--color-text-muted:       #C9B89A;  /* Muted cream for secondary text */
--color-text-dark:        #1A0A08;  /* Dark text on cream sections */
--color-border-check:     #000000;  /* Checkered pattern */
--color-cta-whatsapp:     #25D366;  /* WhatsApp green */
--color-cta-primary:      #E8A020;  /* Amber CTA buttons */
```

### Color Zones (scroll behavior)

| Zone | Background | Text |
|---|---|---|
| Navigation | Transparent → Brand primary (on scroll) | Cream |
| Hero | Brand primary / dark maroon | Cream |
| Featured Products | Near-black (#1A0A08) | Cream |
| Brand Statement | Brand accent or cream | Dark |
| Smash Process | Near-black | Cream |
| Menu Section | Dark maroon or dark | Cream |
| AI Section | Dark with subtle texture | Cream |
| Offers | Cream or accent | Dark |
| Locations | Brand primary | Cream |
| Gallery | Near-black | Cream |
| Footer | Brand primary / very dark | Cream |

Color zone shifts should feel intentional and cinematic, not jarring.

---

## Typography System

> **Important:** Font names below are inspired by Monty's visual style. Official fonts TBC_FROM_CLIENT. Replit may select closest matching alternatives if official fonts are unavailable.

### Recommended Font Direction

**Display / Hero (Logo-adjacent):**
- Style: Bold slab serif or heavy serif
- Candidates: `Playfair Display Bold`, `DM Serif Display`, `Libre Baskerville Bold`, `Cormorant Garamond Black`
- Usage: Section headlines, brand statement, hero tagline

**Brand Wordmark Style:**
- Style: Heavy slab serif with tight letter-spacing
- Candidates: `Roboto Slab ExtraBold`, `Zilla Slab Bold`, `Arvo Bold`
- Usage: Replicate MONTY'S wordmark styling in web context

**Script / Accent:**
- Style: Handwritten or casual script
- Candidates: `Dancing Script`, `Caveat`, `Pacifico`
- Usage: Accent copy ("Smashed with love", hero subtitle)

**Body / Utility:**
- Style: Clean, legible sans-serif
- Candidates: `Inter`, `DM Sans`, `Outfit`
- Usage: Descriptions, labels, navigation, dashboard

### Type Scale

```
--type-display-xl:  96px–128px  (hero headline, brand statement)
--type-display-lg:  64px–80px   (section headers)
--type-display-md:  48px–56px   (feature headlines)
--type-heading:     32px–40px   (section subheads, product names)
--type-subheading:  24px–28px   (labels, card titles)
--type-body:        16px–18px   (descriptions, body copy)
--type-small:       13px–14px   (captions, metadata, tags)
--type-micro:       11px–12px   (legal, fine print)
```

---

## Visual Hierarchy

### Page-Level Hierarchy

1. **Food photography** — always the primary visual element
2. **Brand typography** — large, confident, never timid
3. **Navigation** — present but unobtrusive
4. **CTA** — persistent, clear, never hidden
5. **Descriptive copy** — supportive, not leading

### Section-Level Hierarchy

Hero: Burger image → Typography → CTA
Menu: Category → Product card → Price → Order CTA
AI: Entry prompt → Chat → Recommendation cards
Locations: Map → Address → Hours → CTA

---

## Layout Rhythm

### Horizontal Spacing
```
Gutter: 24px mobile / 48px tablet / 80px desktop
Max content width: 1440px
Wide sections: Full bleed (hero, process, gallery)
Contained sections: Max 1200px centered
```

### Vertical Spacing
```
Section height: varies — hero 100vh, others natural
Section padding-y: 80px mobile / 120px desktop
Between section elements: 32px–48px
```

### Grid
```
Mobile: 1 column (single product card)
Tablet: 2 columns
Desktop: 3 columns (products) / 4 columns (menu grid)
```

---

## Hero Philosophy

### The "Smash" Hero Concept

```
01  Monty's burger fills 70–80% of viewport
02  Large typography enters: "PERFECTLY SMASHED."
03  Subtle floating / parallax movement on burger
04  Scroll begins
05  Short compression / smash animation (optional: burger squishes slightly)
06  Typography reveals: "DEEPLY SATISFYING."
07  CTA appears: "Explore Menu" + "Order on WhatsApp"
08  Natural transition into featured products section
```

**Key constraints:**
- Do NOT create a 300–400vh hero
- The smash interaction should be short, impactful, and optional — a surprise
- Must work without the smash interaction if assets don't allow it
- Hero must be stunning on mobile as well

### Hero Implementation Preference

**Option A (Preferred):** Transparent burger PNG + GSAP floating animation on brand-color background
**Option B:** Full-bleed moody dark food photograph + text overlay
**Option C:** Short looping video + text overlay
**Option D:** Hybrid — dark photo + transparent PNG floating on top + GSAP

Replit should choose after assessing available Monty's assets.

---

## Food Photography Principles

The photography is the restaurant.

Rules for displaying Monty's photography:
1. Never crop in a way that removes the burger's personality
2. Never flatten with heavy CSS filters — preserve the natural warmth
3. Never add strong drop shadows that feel artificial
4. Always show texture — the cheese, the sauce, the crust
5. On hover: subtle scale or parallax — the burger should feel alive
6. Cards should have generous padding so the food can breathe

---

## Navigation Design

### Desktop Navigation
- Transparent at top → Brand primary color on scroll
- Logo left, links center or right
- Persistent WhatsApp CTA button on right (amber or green)
- Smooth color transition on scroll (not a jarring jump)
- Font: clean sans-serif, cream color

### Mobile Navigation
- Hamburger icon or slide-out drawer
- Full-screen or side drawer
- WhatsApp button prominent
- Simple, generous touch targets

### Nav Items
```
Home  |  Menu  |  About  |  Offers  |  Locations  |  [Order on WhatsApp]
```

---

## Section Design Principles

### Featured Products
- 3 signature burgers in a horizontal reveal or grid
- Product name + short description + price
- Hover: gentle lift or scale
- CTA: "View Full Menu"

### Brand Statement Section
- Full-width typographic moment
- One line: could be the tagline or a key phrase
- Dark or brand-accent background
- Optionally animated (character-by-character reveal)

### Smash Process Section
- Video loop preferred (grill, smash action, assembly)
- Fallback: full-bleed dark photo
- Text overlay: "The Craft Behind the Smash" or similar
- Should feel like a TV commercial frame

### Menu Section
- Category tabs: Burgers / Add Ons / Crinkle Fries
- Filter: Veg / Non-Veg
- Product grid: image + name + price + "Order" button
- Price displayed clearly in amber/accent color
- Veg indicator (green dot) for Paneer Burger

### AI Assistant Section
- Entry via floating button or dedicated section
- Mascot avatar (Monty's burger character) as AI face
- Chat drawer slides in from right
- Conversation feels warm and knowledgeable
- Recommendation cards appear in chat

### Offers Section
- Card-based layout
- Amber accent color for offer highlights
- "Valid until [date]" — only if verified data
- No fake offers

### Locations Section
- Card per location: address + hours + directions link
- Map embed or static map with directions CTA
- WhatsApp order button prominent

### Gallery / Social Section
- Reel grid or carousel
- Autoplay muted on desktop
- Instagram link prominent
- Caption optional

### Footer
- Checkered pattern border (brand pattern)
- Logo, tagline
- Quick links
- Contact / WhatsApp
- Social links
- "© MONTY'S" + year
- Subtle "Powered by GRUPINV" (discuss with client)

---

## CTA Design

### Primary CTA: Order on WhatsApp
```css
background: #25D366; /* WhatsApp green */
color: #FFFFFF;
font-weight: 700;
padding: 14px 28px;
border-radius: 8px;
```

### Secondary CTA: Explore Menu
```css
background: transparent;
border: 2px solid #E8A020; /* amber */
color: #E8A020;
```

### Ghost CTA
```css
background: transparent;
border: 1px solid rgba(245, 237, 212, 0.4);
color: #F5EDD4;
```

CTA philosophy:
- Always present but never desperate
- Primary action is WhatsApp order or menu exploration
- Never add CTAs that do nothing

---

## Motion Language

### Overall Pacing
- Premium. Confident. Not rushed.
- Smooth cubic-ease — not bouncy or spring-loaded
- Burger elements move like they have weight

### GSAP Easing Guidelines
```
Standard: power2.out
Dramatic: power4.out
Subtle hover: power1.inOut
Spring-like: none — avoid unless justified
```

### Animation Categories
Defined in full in ANIMATION_SPEC.md

---

## Dashboard Design Relationship

The owner dashboard should:
- Use Monty's branding SUBTLY (logo, colors)
- Feel calm, clear, and operational — NOT emotional
- Use shadcn/ui primitives for consistency
- Recharts for data visualization
- Dark or neutral background — not the moody maroon of the public site
- Typography: clean, utilitarian (Inter or DM Sans)

The dashboard must clearly say "DEMO DATA" on all synthetic metrics.

---

## Anti-Patterns — What NOT To Do

```
DO NOT use clip art or stock photo food
DO NOT use bright primary colors (red/yellow fast food palette)
DO NOT design like a SaaS landing page
DO NOT use excessive gradient overlays
DO NOT add animations that slow page load
DO NOT use hover effects that hide content
DO NOT add music or autoplay audio
DO NOT use fake star ratings
DO NOT invent testimonials
DO NOT use decorative buttons that do nothing
DO NOT center ALL text — use alignment for rhythm
DO NOT use Comic Sans, Papyrus, or novelty fonts
DO NOT make the AI section look like ChatGPT
DO NOT use loading spinners for core content
DO NOT display empty placeholder boxes
DO NOT show "Coming Soon" sections in demo
```

---

## Responsive Design

### Mobile-First Principles
- Hero works at 375px width (small mobile)
- Typography scales down gracefully
- CTA buttons are full-width on mobile
- WhatsApp button is always reachable (sticky bottom or nav)
- No horizontal scroll at any breakpoint
- Touch targets: minimum 44x44px

### Breakpoints
```
xs:  375px   (small mobile)
sm:  430px   (mobile)
md:  768px   (tablet)
lg:  1024px  (desktop)
xl:  1280px  (large desktop)
2xl: 1440px+ (wide desktop)
```

### Animation on Mobile
- Simplify or remove heavy scroll choreography
- Fade transitions preferred over complex parallax
- Video poster frame shown on slow connections
- Reduce simultaneous animations

---

## Accessibility

- Semantic HTML throughout
- One `<h1>` per page
- Proper heading hierarchy: h1 → h2 → h3
- All images have meaningful alt text
- Focus states visible (not removed)
- Color contrast: minimum 4.5:1 for body, 3:1 for large text
- Keyboard navigable
- Accessible forms and dialogs
- Chart summaries for screen readers
- `prefers-reduced-motion` respected — replace animations with fades/static

---

## Performance Targets

| Metric | Target |
|---|---|
| LCP (Largest Contentful Paint) | < 2.5s |
| FID / INP | < 200ms |
| CLS | < 0.1 |
| Total page weight (homepage) | < 2MB |
| Image format | WebP with JPG fallback |
| Video | Compressed, autoplay muted, poster frame |
| JS bundle | Code-split, lazy-loaded below fold |
| Animations | Max 3–4 simultaneous GSAP tweens |

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
