# AI_RAG_SPEC.md
# Monty's Burger — AI Menu Assistant Architecture
# GRUPINV Client Project

---

## Design Principle

> The AI assistant must NEVER operate as an unrestricted language model.

All Monty's factual information (products, prices, offers, locations, hours, allergens) must come from verified structured data sources. The LLM is the conversation layer, not the knowledge source.

---

## 1. System Overview

### 1.1 Pipeline Summary

```
User Input
    ↓
Intent Classification
    ↓
Entity & Constraint Extraction
    ↓
Structured Data Query (menu.json, offers.json, locations.json)
    ↓
Semantic Retrieval (faq.json, brand-knowledge.json) if needed
    ↓
Context Assembly
    ↓
LLM Generation (grounded only in retrieved context)
    ↓
Output Validation (no hallucinated facts)
    ↓
Response with recommendation IDs
    ↓
UI Response + Analytics Event
```

### 1.2 Demo vs Production

| Layer | Demo Implementation | Production Implementation |
|---|---|---|
| Intent Classification | Rule-based keyword matching | Fine-tuned classifier or LLM-based |
| Structured Query | In-memory menu.json | Database query |
| Semantic Retrieval | Fuzzy match on FAQ | Vector embeddings + similarity search |
| LLM Layer | Deterministic template responses | LLM (GPT-4o-mini or Gemini Flash) |
| Conversation State | In-memory (session) | Redis or database-backed |
| Analytics | Local event store | Production analytics service |

---

## 2. Knowledge Sources

### 2.1 Required Knowledge Files

#### `menu.json` (VERIFIED_CLIENT)
Complete product catalog with structured attributes.

```json
{
  "id": "MENU_ITEM_001",
  "name": "Chicken Smash Burger",
  "category": "burgers",
  "price": 320,
  "dietary": ["non-veg"],
  "spiceLevel": null,
  "tags": ["chicken", "smash"],
  "available": true,
  "verificationStatus": "VERIFIED_CLIENT"
}
```

#### `faq.json`

```json
{
  "id": "FAQ_001",
  "question": "Do you do home delivery?",
  "answer": "Yes! We offer dine in, takeaway, and delivery. Order on WhatsApp: 6352013759",
  "verificationStatus": "VERIFIED_CLIENT",
  "source": "Client menu card",
  "lastUpdated": "2026-09-25"
}
```

#### `offers.json`

```json
{
  "id": "OFFER_001",
  "title": "TBC",
  "description": "TBC",
  "validUntil": null,
  "verificationStatus": "TBC_FROM_CLIENT"
}
```

#### `locations.json`

```json
{
  "id": "LOC_001",
  "name": "Monty's Burger — Vadodara",
  "city": "Vadodara",
  "state": "Gujarat",
  "address": "TBC_FROM_CLIENT",
  "phone": "6352013759",
  "whatsapp": "6352013759",
  "hours": "TBC_FROM_CLIENT",
  "googleMapsUrl": "TBC_FROM_CLIENT",
  "verificationStatus": "PARTIAL"
}
```

#### `brand-knowledge.json`

```json
{
  "id": "BK_001",
  "content": "Monty's is a smash burger restaurant in Vadodara. Tagline: Perfectly Smashed. Deeply Satisfying.",
  "verificationStatus": "VERIFIED_CLIENT",
  "source": "Instagram menu images",
  "lastUpdated": "2026-09-25"
}
```

---

## 3. Intent Classification

### 3.1 Intent Types

| Intent | Description | Example |
|---|---|---|
| `PRODUCT_RECOMMENDATION` | User wants a suggestion | "What should I try?" |
| `PRODUCT_FILTER` | User has constraints | "Give me something under Rs.300" |
| `DIETARY_QUERY` | Dietary question | "What's vegetarian?" |
| `SPICE_QUERY` | Spice preference | "I want something spicy" |
| `PRICE_QUERY` | Price-based filtering | "Cheapest burger?" |
| `PRODUCT_INFO` | Specific product question | "What's in the Chicken Smash?" |
| `OFFER_QUERY` | Asking about deals | "Any offers available?" |
| `LOCATION_QUERY` | Location / hours | "Where are you located?" |
| `ORDER_QUERY` | How to order | "How do I place an order?" |
| `COMPARISON` | Compare items | "Chicken Smash vs Double Smash?" |
| `COMBO_QUERY` | Order for multiple | "What can two people order?" |
| `UNKNOWN` | Not classifiable | Log for owner insight |

### 3.2 Entity Extraction

From user input, extract:

```json
{
  "constraints": {
    "maxPrice": 300,
    "minPrice": null,
    "dietary": "veg",
    "spice": "high",
    "category": "burger",
    "quantity": 2
  },
  "namedProduct": "Chicken Smash Burger",
  "namedOffer": null
}
```

### 3.3 Intent Routing

```
PRODUCT_RECOMMENDATION → Structured menu query → LLM formatting
PRODUCT_FILTER         → Structured menu filter → LLM formatting
DIETARY_QUERY          → Dietary filter on menu.json
SPICE_QUERY            → Spice level filter (data or estimate)
PRICE_QUERY            → Price sort/filter on menu.json
PRODUCT_INFO           → Return specific item from menu.json → LLM expansion
OFFER_QUERY            → offers.json lookup
LOCATION_QUERY         → locations.json lookup
ORDER_QUERY            → WhatsApp / FAQ response
COMPARISON             → Return both products → LLM comparison
UNKNOWN                → Log query → Honest "I don't know" + suggest alternatives
```

---

## 4. Structured Data Query Engine

### 4.1 Menu Query Examples

**Input:** "I want something vegetarian under Rs.300"
**Extracted constraints:**
```json
{
  "dietary": ["veg"],
  "maxPrice": 300,
  "available": true
}
```
**Result from menu.json:** `MENU_ITEM_003` (Paneer Burger, Rs.299, veg)

**Input:** "What's your most premium burger?"
**Extracted constraints:**
```json
{
  "category": "burgers",
  "sort": "price_desc",
  "limit": 1
}
```
**Result:** `MENU_ITEM_002` (Double Smash Burger, Rs.399)

**Input:** "I want chicken"
**Extracted constraints:**
```json
{
  "dietary": ["non-veg"],
  "category": "burgers"
}
```
**Result:** `MENU_ITEM_001`, `MENU_ITEM_002`

### 4.2 Query Validation

After structured query:
- If 0 results: return "I couldn't find a match" + suggest browsing full menu
- If 1 result: direct recommendation
- If 2-3 results: present as options
- If 4+ results: summarize category + ask for more preference

---

## 5. Semantic Retrieval (FAQ / Brand Knowledge)

For intent types that don't map to structured queries:
- Fuzzy text search on `faq.json` content field
- Return top 1-2 matching FAQ records
- Pass to LLM for natural language formatting

**Example:** "Do you deliver?" → matches FAQ_001 → formatted naturally

**Production enhancement:** Embed faq.json + brand-knowledge.json with text-embedding-3-small → cosine similarity search.

---

## 6. LLM Generation Layer

### 6.1 System Prompt Structure

```
You are Monty, the friendly AI assistant for Monty's Burger — Vadodara's premium smash burger restaurant.

Your personality:
- Warm, helpful, enthusiastic about burgers
- Short, punchy responses (like Monty's brand voice)
- Never formal or corporate
- Always honest — say "I don't know" if you don't

Your rules:
- ONLY reference products, prices, offers, locations from the provided context
- NEVER invent or guess any product details, prices, allergens, or hours
- If information is marked TBC_FROM_CLIENT, say "I don't have that information yet — please contact us directly"
- Always suggest WhatsApp for ordering or complex queries
- If you cannot find a match for the user's request, suggest the closest alternative from the menu

Context provided:
[STRUCTURED_QUERY_RESULTS]
[FAQ_RESULTS]
[CONVERSATION_HISTORY]
```

### 6.2 Prompt Grounding

The LLM ONLY generates:
- Natural language wrapping of structured data results
- Transitions between recommendation items
- Personality / warmth layer
- Honest "I don't know" phrasing

The LLM does NOT determine:
- Which products to recommend (structured query does this)
- Price information (comes from menu.json)
- Allergen information (comes from structured data or returns null)
- Location/hours (comes from locations.json)

### 6.3 Demo Mode (No LLM)

In demo mode, LLM responses are replaced with deterministic template strings:

```javascript
const DEMO_RESPONSES = {
  PRODUCT_RECOMMENDATION: (items) =>
    `Great choice! Based on what you're looking for, I'd recommend the ${items[0].name} (Rs.${items[0].price}). ${items[0].description} Would you like to order it?`,
  UNKNOWN:
    "Hmm, I'm not sure about that one. Why don't you check the full menu, or ask me what you're in the mood for?",
  LOCATION_QUERY:
    "We're in Vadodara! You can order on WhatsApp at 6352013759, or dine in. Get in touch and we'll sort you out.",
};
```

---

## 7. AI Output Contract

Every AI response returns this internal JSON:

```json
{
  "answer": "Natural language response",
  "intent": "PRODUCT_RECOMMENDATION",
  "recommendationIds": ["MENU_ITEM_001", "MENU_ITEM_002"],
  "sourceIds": ["menu-item-001", "faq-001"],
  "confidence": 0.92,
  "handoffRecommended": false,
  "needsHumanConfirmation": false,
  "unknownQuery": false,
  "unknownQueryText": null
}
```

### Output Validation Rules

Before UI delivery:
1. All `recommendationIds` must exist in `menu.json`
2. All prices in `answer` must match `menu.json` prices exactly
3. Any allergen mention must have `verificationStatus: "VERIFIED_CLIENT"`
4. If `allergenInformation: null` → response must say "allergen info not available"
5. No invented product names

If validation fails → return safe fallback response + log error

---

## 8. Failure Handling

### 8.1 Unknown Question
**Situation:** Intent = UNKNOWN, no structured match
**Response:**
```
"I don't have an answer for that yet. But I can help you:
• Find a burger that matches your taste
• Check the menu
• Connect you to WhatsApp for anything else

What are you in the mood for?"
```
**Action:** Log `ai_unknown_question` event with query text → owner dashboard

### 8.2 Allergen Request
**Situation:** User asks about allergens
**Response:**
```
"I'm sorry, I don't have verified allergen information for our items yet. 
For allergen queries, please contact us directly on WhatsApp: 6352013759"
```
**Rule:** NEVER guess or infer allergens.

### 8.3 Out-of-Stock Item
**Situation:** Item has `available: false`
**Response:**
```
"That item isn't available right now. Can I suggest something similar?"
```

### 8.4 AI Service Failure
**Situation:** LLM or rules engine throws error
**Response:** Graceful fallback UI — "I'm having a moment! Browse the menu directly or reach out on WhatsApp."
**Action:** Log error, do not show technical error to user

---

## 9. Conversation State

```json
{
  "sessionId": "sess_abc123",
  "messages": [
    {
      "role": "user",
      "content": "I want something spicy",
      "timestamp": "2026-09-25T10:00:00Z"
    },
    {
      "role": "assistant",
      "content": "...",
      "intent": "SPICE_QUERY",
      "recommendationIds": ["MENU_ITEM_001"],
      "timestamp": "2026-09-25T10:00:01Z"
    }
  ],
  "lastIntent": "SPICE_QUERY",
  "productContext": ["MENU_ITEM_001"],
  "constraints": {"dietary": null, "maxPrice": null}
}
```

Conversation state is maintained for multi-turn context (max 10 turns in demo).

---

## 10. Analytics Events from AI

Every AI interaction generates analytics:

```javascript
// On open
analytics.track("ai_open", { sessionId, source: "homepage" });

// On query
analytics.track("ai_query", {
  sessionId,
  query: userInput,
  intent: classifiedIntent,
  timestamp
});

// On recommendation
analytics.track("ai_recommendation", {
  sessionId,
  recommendationIds,
  intent,
  confidence
});

// On recommendation click
analytics.track("ai_recommendation_click", {
  sessionId,
  productId,
  action: "view" | "order"
});

// On unknown question
analytics.track("ai_unknown_question", {
  sessionId,
  queryText: userInput,
  intent: "UNKNOWN"
});

// On handoff
analytics.track("ai_handoff", {
  sessionId,
  handoffType: "whatsapp",
  productContext: recommendationIds
});
```

---

## 11. Provider Abstraction

```typescript
interface AIProvider {
  classifyIntent(input: string): Promise<Intent>;
  extractConstraints(input: string): Promise<Constraints>;
  queryStructuredData(constraints: Constraints): MenuItem[];
  generateResponse(context: ResponseContext): Promise<AIResponse>;
  logUnknownQuery(query: string, sessionId: string): void;
}

class DemoAIProvider implements AIProvider {
  // Rule-based, deterministic, no external API
}

class ProductionAIProvider implements AIProvider {
  // LLM + RAG + external API
}
```

---

## 12. Security & Privacy

- No personal information stored in AI conversation logs (no names, phone numbers, addresses)
- Session IDs are anonymous random strings
- AI query text logged for business intelligence — no PII
- Conversation history not persisted beyond session (demo mode)
- Production: explicit data retention policy required

---

## 13. Cost Controls (Production)

- Demo mode: zero API cost (rule-based)
- Production: use smallest capable model (GPT-4o-mini or Gemini Flash)
- Cache frequent queries (TTL: 1 hour for product queries)
- Rate limit: 30 queries per session per hour
- Max conversation length: 10 turns

---

## 14. Example Conversations

### Example A — "What should I try first?"
```
User: "What should I try first?"
Intent: PRODUCT_RECOMMENDATION
Constraint: none
Structured query: featured: true, limit: 1
Result: Chicken Smash Burger (Rs.320)
Response: "If it's your first time, the Chicken Smash Burger is the perfect start. 
           Perfectly smashed chicken patty, cheese & house sauce — Rs.320. 
           Simple. Bold. Delicious. Want to order it on WhatsApp?"
Analytics: ai_recommendation (MENU_ITEM_001)
```

### Example B — "I want veg under Rs.300"
```
User: "Something vegetarian under 300"
Intent: PRODUCT_FILTER
Constraints: dietary=veg, maxPrice=300
Structured query: dietary includes veg, price <= 300
Result: Paneer Burger (Rs.299)
Response: "Our Paneer Burger is perfect for you — paneer patty, cheese & house sauce. 
           Rs.299 and totally satisfying. Want to order?"
Analytics: ai_recommendation (MENU_ITEM_003)
```

### Example C — "Do you have allergen info?"
```
User: "I'm allergic to dairy, is the Chicken Smash safe?"
Intent: PRODUCT_INFO
Result: allergenInformation = null
Response: "I don't have verified allergen information for our menu items. 
           For your safety, please contact us directly on WhatsApp: 6352013759 
           so our team can help you."
Analytics: ai_unknown_question (allergen)
```

---

*Document authored by Claude — Lead Product Architect*
*GRUPINV x Monty's Burger Project — 2026-09-25*
