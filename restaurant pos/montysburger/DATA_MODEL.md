# DATA_MODEL.md
# Monty's Burger — Data Architecture
# GRUPINV Client Project

---

## Data Architecture Overview

### Demo Mode
Customer/menu and dashboard fixture data is static; the Manager Desk and Kitchen operations demo additionally keeps mutable synthetic state in browser `localStorage`. There is no database or API for this demo.
```
menu.json
faq.json
offers.json
locations.json
brand-knowledge.json
demo_data.json (analytics)
localStorage: montys-operations-demo-v1 (synthetic operations)
```

### Production Mode
Data moves to a real database (Supabase, PlanetScale, or equivalent).
Data access via REST API or tRPC routes.

### Provider Pattern
```typescript
interface DataProvider {
  getMenuItems(): Promise<MenuItem[]>;
  getMenuItem(slug: string): Promise<MenuItem | null>;
  getCategories(): Promise<MenuCategory[]>;
  getOffers(): Promise<Offer[]>;
  getLocations(): Promise<Location[]>;
  getFAQs(): Promise<FAQ[]>;
}

class StaticDemoDataProvider implements DataProvider {
  // reads from JSON files
}

class ProductionDatabaseProvider implements DataProvider {
  // reads from database via API
}
```

---

## 1. MenuItem

```typescript
interface MenuItem {
  id: string;                    // "MENU_ITEM_001"
  slug: string;                  // "chicken-smash-burger"
  name: string;                  // "Chicken Smash Burger"
  category: string;              // "cat-burgers"
  description: string;           // "Smashed chicken patty, cheese & house sauce."
  price: number;                 // 320 (INR, paise-free integer)
  currency: "INR";
  imageAssetId: string | null;   // "MENU_ITEM_001_PHOTO"
  tags: string[];                // ["chicken", "smash", "bestseller"]
  dietary: ("veg" | "non-veg" | "egg")[]; // ["non-veg"]
  spiceLevel: number | null;     // 0=none, 1=mild, 2=medium, 3=hot, null=unknown
  ingredients: string[];         // ["chicken patty", "cheese", "house sauce"]
  allergenInformation: string | null; // null = not available — NEVER GUESS
  available: boolean | null;     // null = unknown
  featured: boolean;             // Shows on homepage
  bestSeller: boolean | null;    // null = unverified
  orderUrl: string | null;       // Direct ordering link if available
  verificationStatus: VerificationStatus;
  notes: string | null;          // Internal notes
}

type VerificationStatus =
  | "VERIFIED_CLIENT"
  | "VERIFIED_PUBLIC"
  | "PUBLIC_REFERENCE_ONLY"
  | "TBC_FROM_CLIENT"
  | "PLACEHOLDER_REQUIRED"
  | "DEMO_ONLY"
  | "NOT_AVAILABLE";
```

---

## 2. MenuCategory

```typescript
interface MenuCategory {
  id: string;           // "cat-burgers"
  name: string;         // "Burgers"
  slug: string;         // "burgers"
  description: string;  // "Simple Bold Delicious"
  displayOrder: number; // 1
  available: boolean;
  iconAssetId: string | null;
}
```

---

## 3. Offer

```typescript
interface Offer {
  id: string;
  title: string;
  description: string;
  discount: DiscountType | null;
  applicableProductIds: string[] | null;  // null = all products
  validFrom: string | null;   // ISO date
  validUntil: string | null;  // ISO date
  conditions: string | null;
  imageAssetId: string | null;
  active: boolean;
  verificationStatus: VerificationStatus;
  isDemo: boolean;  // true = synthetic demo offer, must be labeled
}

interface DiscountType {
  type: "percentage" | "flat" | "bogo" | "combo";
  value: number | null;
}
```

---

## 4. Location

```typescript
interface Location {
  id: string;            // "LOC_001"
  name: string;          // "Monty's Burger — Vadodara"
  city: string;          // "Vadodara"
  state: string;         // "Gujarat"
  country: string;       // "India"
  address: string | null; // TBC_FROM_CLIENT
  pincode: string | null;
  phone: string;         // "6352013759"
  whatsapp: string;      // "6352013759"
  hours: DailyHours | null; // TBC_FROM_CLIENT
  googleMapsUrl: string | null;
  swiggyUrl: string | null;
  zomatoUrl: string | null;
  imageAssetId: string | null;
  active: boolean;
  verificationStatus: VerificationStatus;
}

interface DailyHours {
  monday: string | null;
  tuesday: string | null;
  wednesday: string | null;
  thursday: string | null;
  friday: string | null;
  saturday: string | null;
  sunday: string | null;
}
```

---

## 5. MediaAsset

```typescript
interface MediaAsset {
  id: string;              // "HOME_HERO_BURGER_01"
  filename: string;
  title: string;
  assetType: AssetType;
  url: string | null;      // null until uploaded
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  fileSize: number | null; // bytes
  format: "jpg" | "png" | "webp" | "svg" | "mp4" | "webm" | null;
  altText: string;
  caption: string | null;
  priority: "P0_REQUIRED" | "P1_HIGH" | "P2_ENHANCEMENT" | "P3_OPTIONAL";
  verificationStatus: VerificationStatus;
  usageRights: string;
}

type AssetType =
  | "LOGO_VECTOR"
  | "LOGO_MARK"
  | "BRAND_PATTERN"
  | "HERO_PHOTO"
  | "HERO_VIDEO"
  | "PRODUCT_PHOTO"
  | "MENU_PHOTO"
  | "PROCESS_VIDEO"
  | "PROCESS_PHOTO"
  | "LOCATION_PHOTO"
  | "INTERIOR_PHOTO"
  | "SOCIAL_VIDEO"
  | "SOCIAL_PHOTO"
  | "OFFER_BANNER"
  | "MAP_EMBED";
```

---

## 6. FAQ

```typescript
interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: "ordering" | "menu" | "location" | "dietary" | "general";
  verificationStatus: VerificationStatus;
  source: string;
  lastUpdated: string;  // ISO date
}
```

**Verified FAQ entries (from client materials):**

```json
[
  {
    "id": "FAQ_001",
    "question": "How can I order?",
    "answer": "Order via WhatsApp at 6352013759. We offer Dine In, Takeaway, and Delivery.",
    "category": "ordering",
    "verificationStatus": "VERIFIED_CLIENT",
    "source": "Client menu card",
    "lastUpdated": "2026-09-25"
  },
  {
    "id": "FAQ_002",
    "question": "Do you do home delivery?",
    "answer": "Yes! We offer Dine In, Takeaway, and Delivery. Message us on WhatsApp: 6352013759.",
    "category": "ordering",
    "verificationStatus": "VERIFIED_CLIENT",
    "source": "Client menu card",
    "lastUpdated": "2026-09-25"
  },
  {
    "id": "FAQ_003",
    "question": "What vegetarian options do you have?",
    "answer": "Our Paneer Burger is a delicious vegetarian option — paneer patty, cheese & house sauce for Rs.299.",
    "category": "dietary",
    "verificationStatus": "VERIFIED_CLIENT",
    "source": "menu.json — dietary: [veg]",
    "lastUpdated": "2026-09-25"
  },
  {
    "id": "FAQ_004",
    "question": "Where are you located?",
    "answer": "We are in Vadodara. For our exact address and directions, please message us on WhatsApp: 6352013759.",
    "category": "location",
    "verificationStatus": "PARTIAL",
    "source": "Public sources (city only)",
    "lastUpdated": "2026-09-25"
  }
]
```

---

## 7. AIConversation

```typescript
interface AIConversation {
  id: string;
  sessionId: string;
  startTime: string;
  endTime: string | null;
  turnCount: number;
  messages: AIMessage[];
  finalIntent: string | null;
  recommendationIds: string[];
  converted: boolean;          // Did session result in WhatsApp handoff?
  isDemo: boolean;
}
```

---

## 8. AIMessage

```typescript
interface AIMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  intent: string | null;       // assistant messages only
  recommendationIds: string[]; // assistant messages only
  confidence: number | null;
  wasUnknown: boolean;
  timestamp: string;
}
```

---

## 9. AnalyticsEvent

```typescript
interface AnalyticsEvent {
  id: string;
  event: string;               // "menu_item_view", "whatsapp_click", etc.
  sessionId: string;
  properties: Record<string, unknown>;
  timestamp: string;
  device: "mobile" | "tablet" | "desktop";
  page: string;
  isDemo: boolean;
}
```

---

## 10. Session

```typescript
interface Session {
  id: string;
  startTime: string;
  lastActivityTime: string;
  referrer: string | null;
  device: "mobile" | "tablet" | "desktop";
  eventCount: number;
  converted: boolean;         // WhatsApp handoff occurred
  isDemo: boolean;
}
```

---

## 11. OrderIntent

```typescript
interface OrderIntent {
  id: string;
  sessionId: string;
  items: OrderIntentItem[];
  estimatedTotal: number;
  source: string;
  fromAI: boolean;
  aiConversationId: string | null;
  whatsappMessageSent: boolean; // true when wa.me link opened
  timestamp: string;
  isDemo: boolean;
}

interface OrderIntentItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}
```

---

## 12. WhatsAppHandoff

```typescript
interface WhatsAppHandoff {
  id: string;
  sessionId: string;
  orderIntentId: string | null;
  productIds: string[];
  messageText: string;
  source: string;
  timestamp: string;
  isDemo: boolean;
}
```

---

## 13. DemoFixture

```typescript
interface DemoFixture {
  id: string;
  type: "analytics" | "ai_conversation" | "order_intent";
  data: unknown;
  timestamp: string;
  dayOffset: number;    // 0 = today, -1 = yesterday, etc.
  isDemo: true;         // Always true
}
```

---

## 14. AdminUser (Production Only)

```typescript
interface AdminUser {
  id: string;
  email: string;         // NOT stored in demo
  role: "owner" | "manager" | "viewer";
  locationIds: string[]; // Which locations they can view
  createdAt: string;
  lastLogin: string;
}
```

---

## 15. DemoOperationsState (Browser-local demo only)

`src/operations.tsx` defines the mutable operations model used by the Manager Desk and Kitchen board. It is separate from the static analytics fixtures and from website WhatsApp order intents.

```typescript
type OrderStatus =
  | "NEW" | "ACCEPTED" | "PREPARING" | "READY" | "COMPLETED"
  | "CANCEL_REQUESTED" | "CANCELLED";
type OrderSource = "counter" | "whatsapp" | "demo_web" | "delivery";

interface DemoOrder {
  id: string;
  tokenNumber: string;
  createdAt: string;           // ISO timestamp
  updatedAt: string;           // ISO timestamp
  revision: number;            // Status/decision revision for cross-tab conflict resolution
  priorityUpdatedAt: string;   // Priority updates merge separately from status updates
  source: OrderSource;         // Illustrative label, not verified provenance
  status: OrderStatus;
  previousStatus?: OrderStatus;
  items: { menuItemId: string; name: string; quantity: number; notes?: string }[];
  total: number;               // Illustrative subtotal; no payment
  preparationStartedAt?: string;
  readyAt?: string;
  completedAt?: string;
  priority: "normal" | "high";
  cancellationReason?: string;
  verificationStatus: "DEMO_SYNTHETIC";
}

interface OperationsEvent {
  id: string;
  timestamp: string;
  type: string;
  message: string;
  orderId?: string;
  tokenNumber?: string;
  details?: string;
}

type Availability = Record<string, { available: boolean; updatedAt: string }>;

interface DemoOperationsState {
  resetAt: string;
  orders: DemoOrder[];
  availability: Availability;
  offer: {
    active: boolean;
    name: string;
    updatedAt: string;
    engagements: number;
  };
  prepTargetMinutes: number;
  settingsUpdatedAt: string;
  activity: OperationsEvent[];
}
```

When no valid saved operations state exists, the demo seeds 16 orders with tokens M041–M056 across NEW, ACCEPTED, PREPARING, READY, COMPLETED, and CANCEL_REQUESTED. Items and subtotal values derive from the current menu data; timestamps are relative to seed time. One seeded order is awaiting a manager's cancellation decision. The demo's Generate Demo Order control creates an additional synthetic `demo_web` order using currently available items; its item selection is random, and it does not originate from customer checkout. Generated tokens include a random suffix (for example, `M057-A1B2C3D4`) so concurrent tabs do not display the same token for separate generated orders.

The full state is stored under `montys-operations-demo-v1` in `localStorage` and synchronized between same-browser tabs through a `BroadcastChannel` of the same name and the `storage` event. Storage unavailability leaves the current tab able to use in-memory state; this does not provide cross-device or server synchronization. Availability is demo state layered over the static menu: changing it updates the public menu's order affordances and Ask Monty's recommendations. It is not live inventory. The sample offer defaults disabled and its switch never creates or confirms a real campaign.

The Manager Desk's Reset Demo action recreates this seed state (orders, availability, offer, settings, and operations activity). Seed order IDs change with the reset epoch so a dialog opened before reset cannot update a new order with the same token. It does not clear the separate browser-local analytics event store or the kitchen sound preference.

---

## File Structure Reference

```
/src/
  /data/                    (static JSON data sources)
    menu.json
    faq.json
    offers.json
    locations.json
    brand-knowledge.json
    demo_data.json
  
  /types/                   (TypeScript interfaces)
    menu.ts
    analytics.ts
    ai.ts
    dashboard.ts
  
  /providers/               (data provider abstraction)
    DataProvider.ts
    DemoDataProvider.ts
    ProductionDataProvider.ts
    AIProvider.ts
    DemoAIProvider.ts
    ProductionAIProvider.ts
    AnalyticsProvider.ts
    DemoAnalyticsProvider.ts
    ProductionAnalyticsProvider.ts
    WhatsAppProvider.ts
    DemoWhatsAppProvider.ts
    ProductionWhatsAppProvider.ts
```

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
