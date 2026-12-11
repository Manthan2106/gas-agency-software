import { describe, expect, it } from 'vitest';
import { normalizeCart } from './cart';
import { menuItems } from './data';
import {
  appendGeneratedOrder, appendWebsiteOrder, applyOrderStatus, changeAvailability, createGeneratedOrder,
  createSeedState, createWebsiteOrderRecord, operationalMetrics, websiteOrderInsights, websiteOrderMetrics,
  type DemoOperationsState,
} from './operations';

const timestamp = '2026-09-25T10:00:00.000Z';
const featuredItem = menuItems[0];
const atMinute = (minute: number) => new Date(Date.parse(timestamp) + minute * 60_000).toISOString();

describe('website demo order creation', () => {
  it('snapshots trusted menu pricing and aggregates duplicate cart lines', () => {
    const state = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(state, {
      items: [
        { menuItemId: featuredItem.id, quantity: 1 },
        { menuItemId: featuredItem.id, quantity: 2 },
      ],
      customerName: '  Demo Guest  ',
      orderType: 'dine_in',
      tableInfo: ' Table 4 ',
      notes: '  Extra napkins  ',
    }, timestamp);

    expect(order).toMatchObject({
      tokenNumber: 'M057',
      source: 'website',
      status: 'PLACED',
      orderType: 'dine_in',
      customerName: 'Demo Guest',
      tableInfo: 'Table 4',
      notes: 'Extra napkins',
      dataStatus: 'DEMO',
      verificationStatus: 'DEMO_WEBSITE',
      subtotal: featuredItem.price * 3,
      total: featuredItem.price * 3,
      items: [{
        menuItemId: featuredItem.id,
        name: featuredItem.name,
        quantity: 3,
        unitPrice: featuredItem.price,
        subtotal: featuredItem.price * 3,
      }],
    });
  });

  it('does not let Kitchen skip Manager acceptance', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
      orderType: 'pickup',
    }, timestamp);
    const withOrder = appendWebsiteOrder(base, order);

    expect(applyOrderStatus(withOrder, order.id, 'PREPARING', undefined, timestamp)).toBe(withOrder);

    const accepted = applyOrderStatus(withOrder, order.id, 'ACCEPTED', undefined, timestamp);
    expect(accepted.orders.find(item => item.id === order.id)).toMatchObject({
      status: 'ACCEPTED',
      acceptedAt: timestamp,
      managerAcceptedBy: 'Demo Manager',
    });
    expect(applyOrderStatus(accepted, order.id, 'PREPARING', undefined, timestamp).orders.find(item => item.id === order.id)?.status).toBe('PREPARING');
  });

  it('records a website order event without logging customer free text', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
      customerName: 'Private Name',
      notes: 'Private kitchen note',
      orderType: 'pickup',
    }, timestamp);
    const appended = appendWebsiteOrder(base, order);

    expect(appended.orders).toContainEqual(order);
    expect(appended.activity[0]).toMatchObject({
      type: 'website_order_placed',
      orderId: order.id,
      tokenNumber: order.tokenNumber,
    });
    expect(JSON.stringify(appended.activity)).not.toContain('Private Name');
    expect(JSON.stringify(appended.activity)).not.toContain('Private kitchen note');
  });

  it('rejects empty, invalid, over-limit and unavailable cart contents', () => {
    const base = createSeedState(Date.parse(timestamp));
    const input = { orderType: 'pickup' as const };

    expect(() => createWebsiteOrderRecord(base, { ...input, items: [] }, timestamp)).toThrow(/at least one/i);
    expect(() => createWebsiteOrderRecord(base, { ...input, items: [{ menuItemId: 'unknown', quantity: 1 }] }, timestamp)).toThrow(/menu/i);
    expect(() => createWebsiteOrderRecord(base, { ...input, items: [{ menuItemId: featuredItem.id, quantity: 21 }] }, timestamp)).toThrow(/1 to 20/i);
    expect(() => createWebsiteOrderRecord(base, {
      ...input,
      items: [{ menuItemId: featuredItem.id, quantity: 11 }, { menuItemId: featuredItem.id, quantity: 10 }],
    }, timestamp)).toThrow(/20 per order/i);

    const unavailable: DemoOperationsState = {
      ...base,
      availability: {
        ...base.availability,
        [featuredItem.id]: { available: false, updatedAt: timestamp },
      },
    };
    expect(() => createWebsiteOrderRecord(unavailable, {
      ...input,
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
    }, timestamp)).toThrow(/unavailable/i);
  });
});

describe('full customer-to-Owner order pipeline', () => {
  const journeys = [
    { name: 'single-item pickup', item: menuItems[0], quantity: 1, orderType: 'pickup' as const },
    { name: 'multi-item pickup', item: menuItems[1], quantity: 3, orderType: 'pickup' as const },
    { name: 'single-item dine-in', item: menuItems[2], quantity: 1, orderType: 'dine_in' as const, tableInfo: 'Table 2' },
    { name: 'group dine-in', item: menuItems[3], quantity: 4, orderType: 'dine_in' as const, tableInfo: 'Patio 1' },
    { name: 'pickup with guest details', item: menuItems[4], quantity: 2, orderType: 'pickup' as const, customerName: 'Demo Guest' },
    { name: 'dine-in with kitchen note', item: menuItems[5], quantity: 2, orderType: 'dine_in' as const, tableInfo: 'Table 8', notes: 'Serve sauces separately' },
  ];

  it.each(journeys)('$name reaches completed status and Owner metrics', scenario => {
    const initial = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(initial, {
      items: [{ menuItemId: scenario.item.id, quantity: scenario.quantity }],
      orderType: scenario.orderType,
      customerName: scenario.customerName,
      tableInfo: scenario.tableInfo,
      notes: scenario.notes,
    }, timestamp);
    const placed = appendWebsiteOrder(initial, order, timestamp);

    expect(order.status).toBe('PLACED');
    expect(websiteOrderMetrics(placed)).toEqual({
      totalOrders: 1, awaitingManager: 1, kitchenQueue: 0, completedOrders: 0, completedValue: 0,
    });

    const accepted = applyOrderStatus(placed, order.id, 'ACCEPTED', undefined, atMinute(1));
    expect(accepted.orders.find(item => item.id === order.id)?.status).toBe('ACCEPTED');
    expect(websiteOrderMetrics(accepted)).toMatchObject({ awaitingManager: 0, kitchenQueue: 1, completedOrders: 0 });

    const preparing = applyOrderStatus(accepted, order.id, 'PREPARING', undefined, atMinute(2));
    expect(preparing.orders.find(item => item.id === order.id)?.preparationStartedAt).toBe(atMinute(2));
    const ready = applyOrderStatus(preparing, order.id, 'READY', undefined, atMinute(8));
    expect(ready.orders.find(item => item.id === order.id)?.readyAt).toBe(atMinute(8));
    expect(websiteOrderMetrics(ready)).toMatchObject({ kitchenQueue: 1, completedOrders: 0, completedValue: 0 });

    const completed = applyOrderStatus(ready, order.id, 'COMPLETED', undefined, atMinute(9));
    expect(completed.orders.find(item => item.id === order.id)?.completedAt).toBe(atMinute(9));
    expect(websiteOrderMetrics(completed)).toEqual({
      totalOrders: 1, awaitingManager: 0, kitchenQueue: 0, completedOrders: 1, completedValue: order.total,
    });
    expect(websiteOrderInsights(completed)).toEqual({
      completedUnits: scenario.quantity,
      averageOrderValue: order.total,
      averagePrepMinutes: 6,
      averageFulfillmentMinutes: 9,
      products: [{
        menuItemId: scenario.item.id,
        name: scenario.item.name,
        units: scenario.quantity,
        orderCount: 1,
        demoValue: order.total,
      }],
    });
    expect(operationalMetrics(completed, Date.parse(atMinute(10))).completedOrders)
      .toBe(operationalMetrics(initial, Date.parse(timestamp)).completedOrders + 1);
  });

  it('does not attach table information to a pickup order', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
      orderType: 'pickup',
      tableInfo: 'Table 9',
    }, timestamp);
    expect(order.tableInfo).toBeUndefined();
  });

  it('rejects unsupported order types', () => {
    const base = createSeedState(Date.parse(timestamp));
    expect(() => createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
      orderType: 'delivery' as never,
    }, timestamp)).toThrow(/choose pickup or dine-in/i);
  });

  it('rejects fractional quantities', () => {
    const base = createSeedState(Date.parse(timestamp));
    expect(() => createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 1.5 }],
      orderType: 'pickup',
    }, timestamp)).toThrow(/quantity from 1 to 20/i);
  });

  it('rejects zero quantities', () => {
    const base = createSeedState(Date.parse(timestamp));
    expect(() => createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 0 }],
      orderType: 'pickup',
    }, timestamp)).toThrow(/quantity from 1 to 20/i);
  });

  it('rechecks availability when checkout creates the order', () => {
    const base = createSeedState(Date.parse(timestamp));
    const unavailable = changeAvailability(base, featuredItem.id, false, atMinute(1));
    expect(() => createWebsiteOrderRecord(unavailable, {
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
      orderType: 'pickup',
    }, atMinute(2))).toThrow(/currently unavailable/i);
  });

  it('keeps synthetic demo orders out of Owner website-order metrics', () => {
    const base = createSeedState(Date.parse(timestamp));
    const synthetic = createGeneratedOrder(base, timestamp, () => 0);
    expect(synthetic).not.toBeNull();
    const withSynthetic = appendGeneratedOrder(base, synthetic!, timestamp);
    expect(websiteOrderMetrics(withSynthetic)).toEqual({
      totalOrders: 0, awaitingManager: 0, kitchenQueue: 0, completedOrders: 0, completedValue: 0,
    });
    expect(websiteOrderInsights(withSynthetic)).toEqual({
      completedUnits: 0,
      averageOrderValue: null,
      averagePrepMinutes: null,
      averageFulfillmentMinutes: null,
      products: [],
    });
  });

  it('removes cancelled orders from waiting and completed Owner counts', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
      orderType: 'pickup',
    }, timestamp);
    const placed = appendWebsiteOrder(base, order, timestamp);
    const cancelled = applyOrderStatus(placed, order.id, 'CANCELLED', 'Customer cancelled', atMinute(1));
    expect(websiteOrderMetrics(cancelled)).toEqual({
      totalOrders: 1, awaitingManager: 0, kitchenQueue: 0, completedOrders: 0, completedValue: 0,
    });
    expect(operationalMetrics(cancelled).cancelledOrders).toBe(1);
  });

  it('rejects skipped Kitchen and Manager transitions without changing the order', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: featuredItem.id, quantity: 1 }],
      orderType: 'pickup',
    }, timestamp);
    const placed = appendWebsiteOrder(base, order, timestamp);
    expect(applyOrderStatus(placed, order.id, 'READY', undefined, atMinute(1))).toBe(placed);
    const accepted = applyOrderStatus(placed, order.id, 'ACCEPTED', undefined, atMinute(2));
    expect(applyOrderStatus(accepted, order.id, 'READY', undefined, atMinute(3))).toBe(accepted);
    const preparing = applyOrderStatus(accepted, order.id, 'PREPARING', undefined, atMinute(4));
    expect(applyOrderStatus(preparing, order.id, 'COMPLETED', undefined, atMinute(5))).toBe(preparing);
  });
});

describe('cart storage normalization', () => {
  it('drops malformed and unknown rows, combines duplicates and caps stale quantities', () => {
    expect(normalizeCart([
      { menuItemId: featuredItem.id, quantity: 4 },
      { menuItemId: featuredItem.id, quantity: 19 },
      { menuItemId: 'not-in-menu', quantity: 1 },
      { menuItemId: featuredItem.id, quantity: 0 },
      { menuItemId: featuredItem.id, quantity: Number.MAX_SAFE_INTEGER + 1 },
      null,
      'bad row',
    ])).toEqual([{ menuItemId: featuredItem.id, quantity: 20 }]);
  });

  it('returns an empty cart for invalid storage shapes', () => {
    expect(normalizeCart(null)).toEqual([]);
    expect(normalizeCart({ items: [{ menuItemId: featuredItem.id, quantity: 1 }] })).toEqual([]);
  });
});