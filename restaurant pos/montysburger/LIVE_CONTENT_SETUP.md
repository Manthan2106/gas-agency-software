# Monty's live content

The public website reads PostgreSQL-backed menu content and showcase slides. The
browser-local Manager, Kitchen and Owner demos remain demonstrations, not actual
restaurant order authority.

## Manager access

The live manager page is available directly at `/owner`, with no owner sign-in.
Its menu, showcase and promo-code APIs are public by request: anyone who visits
the page can add or edit products, upload content, archive products, change offers
and create or pause coupon codes. There is a rate limit, but no authentication or
manager-only permission check. Do not share or publish this page if those controls
should be private.

The manager demo at `/manager-demo` links to the live editor. The menu controls
there change the public catalog; the separate Manager and Kitchen order boards
remain browser-local demonstrations, not a live POS or restaurant order system.

Replit-managed Clerk remains provisioned only for customer one-time WhatsApp
coupon claims and the separate customer-claim verification tools. Development and
production Clerk users remain separate. Cart promo-code application and live
menu editing do not require Clerk.

## Content

- `/owner`: add/edit products, upload images or videos, archive/restore products,
  mark featured/bestseller, and control availability.
- Showcase: create scheduled offers, store highlights and bestseller slides.
  Active slides appear below the homepage navigation; offers also appear on
  `/offers`. Lower display-order numbers appear first.
- Uploads: JPG, PNG, WEBP, GIF, MP4 and WEBM, up to 12 MiB. Images are decoded,
  resized, stripped of metadata and converted to WEBP. SVG is rejected.
- Media bytes are stored in PostgreSQL, not ephemeral server disk. Uploaded media
  URLs are public; do not upload private files. Native byte-range responses support
  video playback. Database-backed media is appropriate for this small catalog,
  but large video libraries should move to dedicated object storage/CDN.
- Public catalog refreshes every 15 seconds while visible and on focus.
- If no published showcase exists, the homepage shows actual featured menu items,
  labelled menu selections, not fictional offers or invented bestseller rankings.

## Coupons

The manager can create percentage or fixed-amount promo codes in the Coupons tab.
Customers can apply a code in `/cart`; the server checks the schedule, expiry,
minimum spend, claim limit, menu availability and current menu prices. The discount
and lower total appear in the cart and demo checkout.

Website checkout remains a browser-local demo: no payment is collected and no live
restaurant order is sent. Applying a cart code or placing a demo order does not
consume coupon claim usage. Claim limits are consumed only when a signed-in
customer claims a one-time WhatsApp reference at `/redeem`. An owner account is
still required to verify and redeem that reference once at the restaurant, via
`/owner-coupon-tools`; this is separate from public cart promo codes.

One-time claims use database transactions, coupon row locks and per-account
idempotency; retries do not double-consume usage. Per-customer claim limits apply
to signed-in claims, not anonymous cart quotes.

## Publishing

The next publish is configured for Autoscale with `npm run build` and `npm run
start`. The existing static published website is unchanged until republished.
Replit's Publish flow applies the development schema to production. Do not add
startup DDL or deployment-build migrations. Development content is not
automatically production content; publish and add the live catalog in production.

Schema source: `server/schema.sql`. Tests: `npm test`, `npm run test:server` and
`npm run build`. Server tests use an isolated temporary development schema and
test-only identity mocks; they do not verify an actual signed-in Clerk session.
