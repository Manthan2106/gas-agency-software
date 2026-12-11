# WHATSAPP_AUTOMATION.md
# Monty's Burger — WhatsApp Conversion Architecture
# GRUPINV Client Project

---

## Overview

WhatsApp is Monty's primary conversion channel. The phone number 6352013759 is verified as the active ordering contact.

This document covers:
1. Click-to-WhatsApp (Demo + Production — P0)
2. Structured message generation
3. Production WhatsApp Business API (P2_PREMIUM)

---

## 1. Click-to-WhatsApp Architecture (Demo + Production)

### 1.1 Mechanism

```
User selects product(s) on website
    ↓
Website generates structured order-intent message
    ↓
User reviews message
    ↓
User taps "Continue on WhatsApp" (explicit action)
    ↓
WhatsApp opens with prefilled message
    ↓
User sends the message manually
    ↓
Monty's team responds and processes order
```

**Critical rule:** The message is NEVER sent automatically. The user must tap Send in WhatsApp themselves.

### 1.2 WhatsApp URL Format

```
https://wa.me/91{phone}?text={urlEncodedMessage}
```

For Monty's:
```
https://wa.me/916352013759?text=...
```

Note: Country code 91 (India) prepended.

### 1.3 Message Format

**Single item:**
```
Hi Monty's! 🍔

I'd like to order:
• Chicken Smash Burger × 1 — ₹320

Estimated total: ₹320

Please confirm availability and delivery details.
Thank you!
```

**Multiple items:**
```
Hi Monty's! 🍔

I'd like to order:
• Double Smash Burger × 1 — ₹399
• Crinkle Fries (Peri Peri, Small) × 1 — ₹79
• Bang Bang Dip × 1 — ₹39

Estimated total: ₹517

Please confirm availability and delivery details.
Thank you!
```

**From AI recommendation:**
```
Hi Monty's! 🍔

I was chatting with your AI assistant and it recommended:
• Chicken Smash Burger × 1 — ₹320

Estimated total: ₹320

Please confirm availability and delivery details.
Thank you!
```

### 1.4 Message Generation Logic

```typescript
function generateWhatsAppMessage(
  items: OrderItem[],
  source: "product_card" | "ai_recommendation" | "menu",
  fromAI: boolean
): string {
  const header = fromAI
    ? "Hi Monty's! 🍔\n\nI was chatting with your AI assistant and it recommended:\n"
    : "Hi Monty's! 🍔\n\nI'd like to order:\n";

  const itemLines = items
    .map((item) => `• ${item.name} × ${item.qty} — ₹${item.price * item.qty}`)
    .join("\n");

  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  const footer = `\nEstimated total: ₹${total}\n\nPlease confirm availability and delivery details.\nThank you!`;

  return header + itemLines + footer;
}
```

### 1.5 Pre-Send Review

Before opening WhatsApp:
1. Show a review modal/bottom sheet
2. Display items + prices clearly
3. Show total estimate
4. "Continue on WhatsApp" button (green, prominent)
5. "Edit Selection" link
6. Small note: "Monty's team will confirm your order on WhatsApp"

```
┌─────────────────────────────────┐
│  Your Order                     │
├─────────────────────────────────┤
│  • Chicken Smash Burger × 1     │
│    ₹320                         │
├─────────────────────────────────┤
│  Estimated Total: ₹320          │
│                                 │
│  [Continue on WhatsApp] 📱      │
│  Edit selection                 │
│                                 │
│  Monty's will confirm your      │
│  order via WhatsApp             │
└─────────────────────────────────┘
```

---

## 2. Attribution

### 2.1 Source Tracking in Message

The message source is logged:
```json
{
  "event": "whatsapp_handoff",
  "source": "ai_recommendation",
  "productIds": ["MENU_ITEM_001"],
  "sessionId": "sess_abc"
}
```

This tells the owner:
- Which products drove WhatsApp contacts
- Whether AI drove the conversion
- Where on the site the user was when they ordered

### 2.2 UTM / Campaign Attribution

For future campaigns, WhatsApp links can carry UTM parameters in a separate tracking field (not in the message text):

```
session.referrer → "instagram" | "zomato" | "google" | "direct"
session.campaign → "offer_diwali" | "launch_promo"
```

These flow into analytics events and dashboard.

---

## 3. WhatsApp Entry Points

| Location | CTA | Analytics source |
|---|---|---|
| Navigation | "Order on WhatsApp" button | nav |
| Hero | "Order on WhatsApp" CTA | hero |
| Featured product card | "Order" | featured_card |
| Menu grid card | "Order" button | menu_card |
| Product detail page | "Order on WhatsApp" | product_detail |
| AI Chat | "Order this" in recommendation card | ai_chat |
| Floating button | WhatsApp icon | floating_button |
| Locations page | "Order from here" | locations |
| Footer | WhatsApp link | footer |

Every entry point fires `whatsapp_click` event.

---

## 4. Failure States

### 4.1 WhatsApp Not Installed (Mobile)
- wa.me link opens the WhatsApp web app in browser
- Web.whatsapp.com opens on desktop — user can still send
- No failure state needed — WhatsApp handles gracefully

### 4.2 Number Not Active
- If 6352013759 is ever changed, update in central config only
- No hardcoded phone numbers in components — always reference `config.whatsapp`

### 4.3 User Doesn't Send Message
- Website cannot know if user sent the message
- `whatsapp_handoff` event = URL opened (user's intent)
- Verified order status requires manual confirmation or API

---

## 5. Production WhatsApp Business API (P2_PREMIUM)

> **This section is P2_PREMIUM scope. Not in demo. Document only for future planning.**
> **Never imply this is implemented unless it is.**

### 5.1 Architecture

```
Website (HTTPS)
    ↓ webhook
WhatsApp Business Platform (Meta)
    ↓
Automation Service (Node.js / Python)
    ↓
Order State Database
    ↓
Owner Notification System
    ↓
Monty's Owner App / Interface
```

### 5.2 Requirements

- Meta Business account verified
- WhatsApp Business API access (via Meta or BSP like Interakt, Gupshup, WATI)
- Webhook endpoint with HTTPS
- Message template pre-approval from Meta for outbound messages

### 5.3 Capabilities (When Implemented)

- Auto-acknowledge incoming orders: "Thanks! We received your order and will confirm shortly."
- Order confirmation notification when team confirms
- Broadcast campaigns to opted-in customers
- FAQ auto-reply for common questions
- Handoff to human agent when needed

### 5.4 Consent

- Customers must opt-in to receive marketing messages
- Transactional messages (order confirmation) can be sent without opt-in
- Opt-in must be explicit and logged

### 5.5 Privacy

- Customer phone numbers stored only if consent given
- GDPR / Indian Personal Data Protection compliance required
- No phone numbers shared with third parties

---

## 6. WhatsApp Analytics (Dashboard)

The owner dashboard WhatsApp section shows:

| Metric | Calculation |
|---|---|
| Total WhatsApp Clicks | Count of `whatsapp_click` events |
| Total Handoffs | Count of `whatsapp_handoff` events |
| Handoff Rate | handoffs / menu_item_cta clicks |
| Top Products Handoffed | `whatsapp_handoff.productIds` distribution |
| Top Conversion Sources | `whatsapp_click.source` distribution |
| AI → WhatsApp Rate | ai_handoff / ai_open |
| Time of Day Distribution | handoffs by hour |

All demo metrics labeled: "DEMO DATA"

---

## 7. WhatsApp Message Quality

Principles for message content:
1. Always start with "Hi Monty's!" — professional but warm
2. Clear itemization — no vague "I want a burger"
3. Estimated total (helpful for customer and Monty's team)
4. Clear request for confirmation
5. Emoji: one burger emoji only — professional, not excessive
6. Never include WhatsApp number in the message itself

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
