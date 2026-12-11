import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AnalyticsProvider } from './analytics';
import { CartProvider } from './cart';
import { CatalogProvider } from './catalog';
import { CapabilitiesProvider } from './platform/capabilities';
import { askMonty } from './ai';
import { menuItems } from './data';
import {
  OperationsProvider, appendGeneratedOrder, appendWebsiteOrder, applyOrderStatus, changeAvailability, createGeneratedOrder,
  createSeedState, createWebsiteOrderRecord, decideCancellation, mergeOperations, operationalMetrics, statusAnalyticsEvent,
  type DemoOperationsState,
} from './operations';

const now = Date.parse('2026-09-25T12:00:00.000Z');
const time = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
const order = (state: DemoOperationsState, token: string) => state.orders.find(item => item.tokenNumber === token)!;

describe('illustrative operations state', () => {
  it('seeds 16 synthetic orders across each active stage and completed history, using only menu.json', () => {
    const state = createSeedState(now);
    expect(state.orders).toHaveLength(16);
    expect(new Set(state.orders.map(item => item.tokenNumber)).size).toBe(16);
    expect(state.orders.map(item => item.status)).toEqual(expect.arrayContaining(['NEW', 'PREPARING', 'READY', 'COMPLETED', 'CANCEL_REQUESTED']));
    for (const entry of state.orders) {
      expect(entry.verificationStatus).toBe('DEMO_SYNTHETIC');
      expect(entry.items.every(line => menuItems.some(item => item.id === line.menuItemId && item.name === line.name))).toBe(true);
      if (entry.readyAt) expect(Date.parse(entry.readyAt)).toBeLessThanOrEqual(now);
      if (entry.completedAt) expect(Date.parse(entry.completedAt)).toBeLessThanOrEqual(now);
    }
  });

  it('moves a Manager-accepted order through Kitchen preparation and ready, then Manager completion', () => {
    const initial = createSeedState(now);
    const id = order(initial, 'M041').id;
    const accepted = applyOrderStatus(initial, id, 'ACCEPTED', undefined, time(1));
    expect(order(accepted, 'M041').status).toBe('ACCEPTED');
    expect(accepted.activity[0].type).toBe('order_accepted');
    expect(statusAnalyticsEvent.ACCEPTED).toBe('manager_order_accepted');
    const preparing = applyOrderStatus(accepted, id, 'PREPARING', undefined, time(2));
    expect(order(preparing, 'M041').preparationStartedAt).toBe(time(2));
    expect(statusAnalyticsEvent.PREPARING).toBe('kitchen_preparation_started');
    const ready = applyOrderStatus(preparing, id, 'READY', undefined, time(7));
    expect(order(ready, 'M041').readyAt).toBe(time(7));
    expect(statusAnalyticsEvent.READY).toBe('kitchen_order_ready');
    const completed = applyOrderStatus(ready, id, 'COMPLETED', undefined, time(9));
    expect(order(completed, 'M041').completedAt).toBe(time(9));
    expect(statusAnalyticsEvent.COMPLETED).toBe('manager_order_completed');
    expect(operationalMetrics(completed, now + 10 * 60_000).completedOrders).toBe(operationalMetrics(initial, now).completedOrders + 1);
    expect(applyOrderStatus(completed, id, 'PREPARING', undefined, time(10))).toBe(completed);
  });

  it('requires Manager acceptance before Kitchen can start a PLACED website order', () => {
    const initial = createSeedState(now);
    const website = createWebsiteOrderRecord(initial, {
      items: [{ menuItemId: menuItems[0].id, quantity: 1 }],
      orderType: 'pickup',
    }, time(1));
    const placed = appendWebsiteOrder(initial, website, time(1));
    const skipped = applyOrderStatus(placed, website.id, 'PREPARING', undefined, time(2));
    expect(order(skipped, website.tokenNumber).status).toBe('PLACED');
    const accepted = applyOrderStatus(placed, website.id, 'ACCEPTED', undefined, time(3));
    expect(order(accepted, website.tokenNumber).status).toBe('ACCEPTED');
  });

  it('keeps a valid cart coupon discount in the demo order total', () => {
    const initial = createSeedState(now);
    const subtotal = menuItems[0].price;
    const website = createWebsiteOrderRecord(initial, {
      items: [{ menuItemId: menuItems[0].id, quantity: 1 }],
      orderType: 'pickup',
      couponCode: 'SAVE10',
      discount: 10,
    }, time(1));
    expect(website.subtotal).toBe(subtotal);
    expect(website.discount).toBe(10);
    expect(website.couponCode).toBe('SAVE10');
    expect(website.total).toBe(subtotal - 10);
    expect(() => createWebsiteOrderRecord(initial, {
      items: [{ menuItemId: menuItems[0].id, quantity: 1 }],
      orderType: 'pickup',
      discount: 10,
    }, time(1))).toThrow(/coupon code/i);
  });

  it('holds cancellation for approval; denial returns to the previous stage and approval cancels', () => {
    const initial = createSeedState(now);
    const id = order(initial, 'M043').id;
    const requested = applyOrderStatus(initial, id, 'CANCEL_REQUESTED', 'Equipment issue', time(1));
    expect(order(requested, 'M043').previousStatus).toBe('PREPARING');
    expect(order(requested, 'M043').cancellationReason).toBe('Equipment issue');
    expect(statusAnalyticsEvent.CANCEL_REQUESTED).toBe('kitchen_cancel_requested');
    expect(operationalMetrics(requested, now).cancellationRequests).toBe(2);
    expect(applyOrderStatus(requested, id, 'CANCELLED', undefined, time(2))).toBe(requested);
    const denied = decideCancellation(requested, id, false, time(2));
    expect(order(denied, 'M043').status).toBe('PREPARING');
    expect(order(denied, 'M043').cancellationReason).toBeUndefined();
    expect(denied.activity[0].type).toBe('manager_cancel_denied');
    const again = applyOrderStatus(denied, id, 'CANCEL_REQUESTED', 'Item unavailable', time(3));
    const approved = decideCancellation(again, id, true, time(4));
    expect(order(approved, 'M043').status).toBe('CANCELLED');
    expect(approved.activity[0].type).toBe('manager_cancel_approved');
    expect(operationalMetrics(approved, now).cancelledOrders).toBe(1);
  });

  it('disables menu intent and assistant recommendations for an unavailable item', () => {
    const initial = createSeedState(now);
    const itemId = 'MENU_ITEM_003';
    const disabled = changeAvailability(initial, itemId, false, time(1));
    expect(disabled.availability[itemId].available).toBe(false);
    expect(disabled.activity[0].type).toBe('menu_item_disabled');
    expect(askMonty('Do you have Paneer Burger?', [itemId]).answer).toMatch(/currently unavailable/i);
    expect(askMonty('Is Paneer Burger dairy-free?', [itemId]).handoffTopic).toBe('allergen');
    expect(askMonty('Is Paneer Burger dairy-free?', [itemId]).answer).toMatch(/allergen information is not available/i);
    expect(askMonty('Is Chicken Smash available?', ['MENU_ITEM_001']).answer).toMatch(/currently unavailable/i);
    expect(askMonty('Something under ₹300', [itemId]).recommendations.every(item => item.id !== itemId)).toBe(true);
    const enabled = changeAvailability(disabled, itemId, true, time(2));
    expect(enabled.availability[itemId].available).toBe(true);
    expect(enabled.activity[0].type).toBe('menu_item_enabled');
  });

  it('generates a synthetic new order only from available menu items with exact prices', () => {
    let state = createSeedState(now);
    for (const item of menuItems.slice(1)) state = changeAvailability(state, item.id, false, time(1));
    const created = createGeneratedOrder(state, time(2), () => 0);
    expect(created?.tokenNumber).toMatch(/^M057-[A-F0-9]{8}$/);
    expect(created?.items.map(line => line.menuItemId)).toEqual([menuItems[0].id]);
    expect(created?.total).toBe(menuItems[0].price);
    expect(created?.verificationStatus).toBe('DEMO_SYNTHETIC');
    const appended = appendGeneratedOrder(state, created!);
    expect(appended.orders).toHaveLength(17);
    expect(appended.activity[0].type).toBe('demo_order_created');
    expect(operationalMetrics(appended, now + 2 * 60_000).waitingOrders).toBe(operationalMetrics(state, now).waitingOrders + 1);
    state = changeAvailability(state, menuItems[0].id, false, time(3));
    expect(createGeneratedOrder(state, time(4), () => 0)).toBeNull();
  });

  it('merges independent Manager/Kitchen updates and availability across tabs, and reset wins', () => {
    const initial = createSeedState(now);
    const manager = applyOrderStatus(initial, order(initial, 'M041').id, 'ACCEPTED', undefined, time(1));
    const kitchen = applyOrderStatus(initial, order(initial, 'M043').id, 'READY', undefined, time(2));
    const availability = changeAvailability(initial, menuItems[0].id, false, time(3));
    const synced = mergeOperations(mergeOperations(manager, kitchen), availability);
    expect(order(synced, 'M041').status).toBe('ACCEPTED');
    expect(order(synced, 'M043').status).toBe('READY');
    expect(synced.availability[menuItems[0].id].available).toBe(false);
    expect(synced.activity).toHaveLength(4);
    const reset = createSeedState(now + 10 * 60_000);
    const afterReset = mergeOperations(synced, reset);
    expect(afterReset.orders).toHaveLength(16);
    expect(afterReset.activity).toHaveLength(1);
    expect(afterReset.availability[menuItems[0].id].available).toBe(true);
    expect(order(afterReset, 'M041').status).toBe('NEW');
    expect(afterReset.orders[0].id).not.toBe(initial.orders[0].id);
    expect(applyOrderStatus(afterReset, initial.orders[0].id, 'CANCEL_REQUESTED', 'Item unavailable', time(11))).toBe(afterReset);
  });

  it('keeps simultaneous generated order tokens distinct and merges both orders', () => {
    const initial = createSeedState(now);
    const a = createGeneratedOrder(initial, time(1), () => 0)!;
    const b = createGeneratedOrder(initial, time(1), () => 0)!;
    expect(a.tokenNumber).toMatch(/^M057-[A-F0-9]{8}$/);
    expect(b.tokenNumber).not.toBe(a.tokenNumber);
    const combined = mergeOperations(appendGeneratedOrder(initial, a), appendGeneratedOrder(initial, b));
    expect(combined.orders).toHaveLength(18);
    expect(combined.activity.filter(item => item.type === 'demo_order_created')).toHaveLength(2);
  });

  it('gives a same-revision cancellation request precedence over preparation, then honors a later manager decision', () => {
    const initial = createSeedState(now);
    const id = order(initial, 'M041').id;
    const started = applyOrderStatus(initial, id, 'PREPARING', undefined, time(2));
    const requested = applyOrderStatus(initial, id, 'CANCEL_REQUESTED', 'Equipment issue', time(1));
    expect(order(mergeOperations(started, requested), 'M041').status).toBe('CANCEL_REQUESTED');
    expect(order(mergeOperations(requested, started), 'M041').status).toBe('CANCEL_REQUESTED');
    const denied = decideCancellation(requested, id, false, time(3));
    expect(order(mergeOperations(denied, started), 'M041').status).toBe('NEW');
    expect(denied.activity[0].type).toBe('manager_cancel_denied');
    const managerCancelled = applyOrderStatus(initial, id, 'CANCELLED', 'Manager cancelled this demo order', time(1));
    expect(order(mergeOperations(managerCancelled, requested), 'M041').status).toBe('CANCELLED');
    expect(order(mergeOperations(requested, managerCancelled), 'M041').status).toBe('CANCELLED');
    expect(statusAnalyticsEvent.CANCELLED).toBe('manager_order_cancelled');
  });

  it('preserves an independent high-priority change when another tab starts preparation', () => {
    const initial = createSeedState(now);
    const id = order(initial, 'M041').id;
    const accepted = applyOrderStatus(initial, id, 'ACCEPTED', undefined, time(1));
    const prioritized: DemoOperationsState = {
      ...accepted,
      orders: accepted.orders.map(item => item.id === id ? { ...item, priority: 'high', priorityUpdatedAt: time(3), updatedAt: time(3) } : item),
    };
    const started = applyOrderStatus(accepted, id, 'PREPARING', undefined, time(2));
    const merged = mergeOperations(prioritized, started);
    expect(order(merged, 'M041').status).toBe('PREPARING');
    expect(order(merged, 'M041').priority).toBe('high');
  });

  it('derives load, waiting time and item aggregation from order state', () => {
    const initial = createSeedState(now);
    const before = operationalMetrics(initial, now);
    const id = order(initial, 'M041').id;
    const after = operationalMetrics(applyOrderStatus(initial, id, 'CANCELLED', 'Manager demo cancellation', time(1)), now + 2 * 60_000);
    expect(after.activeOrders).toBe(before.activeOrders - 1);
    expect(after.cancelledOrders).toBe(before.cancelledOrders + 1);
    expect(after.itemsInQueue.reduce((sum, item) => sum + item.quantity, 0)).toBeLessThan(before.itemsInQueue.reduce((sum, item) => sum + item.quantity, 0));
    expect(['LOW', 'NORMAL', 'BUSY', 'VERY BUSY']).toContain(before.load);
    expect(before.longestWaitMinutes).toBeGreaterThan(0);
  });
});

function storageMock() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, String(value)); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => data.clear(),
    key: (index: number) => [...data.keys()][index] || null,
    get length() { return data.size; },
  };
}

describe('demo routes render independently from the public site', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', storageMock());
    vi.stubGlobal('sessionStorage', storageMock());
    vi.stubGlobal('BroadcastChannel', undefined);
    vi.stubEnv('VITE_CLERK_PUBLISHABLE_KEY', '');
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['/manager-demo?demo=1', 'Manager Desk'],
    ['/kitchen-demo?demo=1', "MONTY'S KITCHEN"],
  ])('%s loads its role-specific interface', (route, title) => {
    const markup = renderToString(<MemoryRouter initialEntries={[route]}><CapabilitiesProvider><AnalyticsProvider><CatalogProvider><OperationsProvider><CartProvider><App /></CartProvider></OperationsProvider></CatalogProvider></AnalyticsProvider></CapabilitiesProvider></MemoryRouter>);
    expect(markup).toContain(title.replaceAll("'", '&#x27;'));
    expect(markup).toContain('DEMO OPERATIONS');
    expect(markup).toContain('Illustrative orders for prototype demonstration');
    expect(markup).not.toContain('site-header');
  });

  it('does not render live menu controls before an authenticated owner session', () => {
    const markup = renderToString(<MemoryRouter initialEntries={['/owner']}><CapabilitiesProvider><AnalyticsProvider><CatalogProvider><OperationsProvider><CartProvider><App /></CartProvider></OperationsProvider></CatalogProvider></AnalyticsProvider></CapabilitiesProvider></MemoryRouter>);
    expect(markup).toContain('secure-shell');
    expect(markup).not.toContain('<form');
    expect(markup).not.toContain('Save product');
  });
});