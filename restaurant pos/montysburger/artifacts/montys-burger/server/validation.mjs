import { z } from 'zod';
import source from '../menu.json' with { type: 'json' };
export class BusinessError extends Error {}

const money = z.number().finite().min(0).max(100000).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use at most two decimal places.');
const time = z.string().datetime({ offset: true });
const scheduled = { startsAt: time.nullable().default(null), endsAt: time.nullable().default(null) };
const safeLink = z.string().max(200).refine(v => /^\/(?!\/)[a-zA-Z0-9/?=&_%#.-]*$/.test(v), 'Use a link within this website, such as /menu.');
export const productSchema = z.object({
  id: z.string().max(90).regex(/^[A-Za-z0-9_-]+$/).optional(),
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.enum(source.categories.map(c => c.id)),
  description: z.string().trim().min(2).max(1000),
  price: money.refine(v => v > 0, 'Price must be greater than zero.'),
  mediaId: z.string().uuid().optional(),
  available: z.boolean().default(true), featured: z.boolean().default(false),
  bestSeller: z.boolean().default(false), dietary: z.array(z.enum(['veg', 'non-veg'])).max(1).default([]),
});
export const slideSchema = z.object({
  id: z.string().uuid().optional(), kind: z.enum(['offer', 'highlight', 'bestseller']),
  title: z.string().trim().min(2).max(100), description: z.string().trim().max(600),
  mediaId: z.string().uuid().optional(), link: safeLink.default('/menu'),
  active: z.boolean().default(true), sortOrder: z.number().int().min(0).max(9999).default(0), ...scheduled,
}).refine(v => !v.startsAt || !v.endsAt || Date.parse(v.endsAt) > Date.parse(v.startsAt), 'End time must follow start time.');
export const couponSchema = z.object({
  id: z.string().uuid().optional(), code: z.string().trim().toUpperCase().min(3).max(32).regex(/^[A-Z0-9_-]+$/),
  discountType: z.enum(['percent', 'fixed']), amount: money.refine(v => v > 0),
  minimumSpend: money.default(0), maxDiscount: money.nullable().default(null),
  startsAt: time.nullable().default(null), endsAt: time,
  maxUses: z.number().int().min(1).max(1000000),
  perCustomerLimit: z.number().int().min(1).max(1000).default(1), active: z.boolean().default(true),
}).refine(v => v.discountType !== 'percent' || v.amount <= 100, 'Percentage cannot exceed 100.')
  .refine(v => !v.startsAt || Date.parse(v.endsAt) > Date.parse(v.startsAt), 'Expiry must follow start time.');
export const cartSchema = z.array(z.object({ menuItemId: z.string().max(90), quantity: z.number().int().min(1).max(20) })).min(1).max(50);
export const claimSchema = z.object({ code: z.string().trim().toUpperCase().min(3).max(32), items: cartSchema, requestId: z.string().uuid() });
export const liveOrderCreateSchema = z.object({
  source: z.enum(['counter', 'whatsapp', 'delivery', 'website']),
  customerName: z.string().trim().max(60).optional(),
  orderType: z.enum(['pickup', 'dine_in']).default('pickup'),
  tableInfo: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(300).optional(),
  items: cartSchema,
});
export const publicOrderCreateSchema = z.object({
  requestId: z.string().uuid(),
  customerName: z.string().trim().max(60).optional(),
  orderType: z.enum(['pickup', 'dine_in']).default('pickup'),
  tableInfo: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(300).optional(),
  items: cartSchema,
}).strict();

export function isScheduledActive(item, now = Date.now()) {
  return item.active && (!item.startsAt || Date.parse(item.startsAt) <= now) && (!item.endsAt || Date.parse(item.endsAt) > now);
}
export function calculateQuote(coupon, products, items, customerClaims = 0, now = Date.now()) {
  if (!isScheduledActive(coupon, now)) throw new BusinessError('This coupon is inactive, not yet available, or expired.');
  if (coupon.used >= coupon.maxUses) throw new BusinessError('This coupon has reached its claim limit.');
  if (customerClaims >= coupon.perCustomerLimit) throw new BusinessError('You have reached the claim limit for this coupon.');
  const ids = new Set();
  let subtotalCents = 0;
  const lines = cartSchema.parse(items).map(line => {
    if (ids.has(line.menuItemId)) throw new BusinessError('Duplicate cart items are not allowed.');
    ids.add(line.menuItemId);
    const product = products.find(p => p.id === line.menuItemId);
    if (!product || product.available === false || product.archived) throw new BusinessError('A menu item is unavailable. Please refresh your cart.');
    const cents = Math.round(product.price * 100) * line.quantity;
    subtotalCents += cents;
    return { menuItemId: product.id, name: product.name, quantity: line.quantity, unitPrice: product.price, subtotal: cents / 100 };
  });
  if (subtotalCents < Math.round(coupon.minimumSpend * 100)) throw new BusinessError(`This coupon requires a minimum spend of ₹${coupon.minimumSpend}.`);
  let discountCents = coupon.discountType === 'percent'
    ? Math.floor(subtotalCents * coupon.amount / 100) : Math.round(coupon.amount * 100);
  if (coupon.maxDiscount !== null) discountCents = Math.min(discountCents, Math.round(coupon.maxDiscount * 100));
  discountCents = Math.min(discountCents, subtotalCents);
  return { lines, subtotal: subtotalCents / 100, discount: discountCents / 100, total: (subtotalCents - discountCents) / 100, code: coupon.code };
}
