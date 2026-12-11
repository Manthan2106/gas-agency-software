import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { menuItems, getMenuItem } from './data';
import { useCatalog } from './catalog';
import { useAnalytics } from './analytics';
import {
  addExpense, addInvestment, addPurchase, adjustStock, createFinanceSeed, deleteExpense,
  deletePurchase, deleteWastage, mergeFinance, recordCompletedSale, recordWastage, saveRecipe,
  updateExpense, updateInventorySettings, updatePurchase, updateWastage,
  type FinanceState,
} from './finance';
import {
  calculateInvoiceTax, createInvoiceRecord, defaultInvoiceSettings, ensureOrderInvoices,
  mergeInvoiceRecords, normalizeInvoiceSettings, saveInvoiceSettings, syncInvoiceForOrder,
  type InvoiceCharge, type InvoiceRecord, type InvoiceSettings, type InvoiceSettingsInput, type InvoiceTaxLine,
} from './invoices';

export type OrderStatus = 'NEW' | 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCEL_REQUESTED' | 'CANCELLED';
export type OrderSource = 'counter' | 'whatsapp' | 'whatsapp_demo' | 'website' | 'demo_web' | 'delivery';
export type OrderType = 'pickup' | 'dine_in';
export type CancelReason = 'Item unavailable' | 'Equipment issue' | 'Duplicate order' | 'Unable to fulfill' | 'Other';
export type DemoOrder = {
  id: string;
  tokenNumber: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  priorityUpdatedAt: string;
  source: OrderSource;
  orderType?: OrderType;
  customerName?: string;
  tableInfo?: string;
  status: OrderStatus;
  previousStatus?: OrderStatus;
  items: { menuItemId: string; name: string; quantity: number; unitPrice?: number; subtotal?: number; notes?: string }[];
  subtotal?: number;
  discount?: number;
  couponCode?: string;
  taxLines?: InvoiceTaxLine[];
  deliveryCharge?: number;
  otherCharges?: InvoiceCharge[];
  total: number;
  notes?: string;
  acceptedAt?: string;
  preparationStartedAt?: string;
  readyAt?: string;
  completedAt?: string;
  managerAcceptedBy?: string;
  priority: 'normal' | 'high';
  cancellationReason?: string;
  dataStatus: 'DEMO' | 'PRODUCTION';
  verificationStatus: 'DEMO_SYNTHETIC' | 'DEMO_WEBSITE' | 'LIVE_STAFF';
};
export type OperationsEvent = {
  id: string;
  timestamp: string;
  type: string;
  message: string;
  orderId?: string;
  tokenNumber?: string;
  details?: string;
};
export type Availability = Record<string, { available: boolean; updatedAt: string }>;
export type DemoOperationsState = {
  resetAt: string;
  orders: DemoOrder[];
  finance: FinanceState;
  invoices: InvoiceRecord[];
  invoiceSettings: InvoiceSettings;
  availability: Availability;
  offer: { active: boolean; name: string; updatedAt: string; engagements: number };
  prepTargetMinutes: number;
  settingsUpdatedAt: string;
  activity: OperationsEvent[];
};

const storageKey = 'montys-operations-demo-v1';
const channelKey = 'montys-operations-demo-v1';
const itemById = { get: (id: string) => getMenuItem(id) || menuItems.find(item => item.id === id) };
const seededSpecs: Array<[number, OrderStatus, OrderSource, number, number, string?]> = [
  [41, 'NEW', 'counter', 3, 0],
  [42, 'ACCEPTED', 'demo_web', 5, 0],
  [43, 'PREPARING', 'whatsapp', 12, 8, 'No onions'],
  [44, 'PREPARING', 'delivery', 6, 4, 'Extra sauce'],
  [45, 'READY', 'counter', 14, 6],
  [46, 'READY', 'whatsapp', 9, 5],
  [47, 'COMPLETED', 'demo_web', 24, 7],
  [48, 'COMPLETED', 'counter', 31, 9],
  [49, 'NEW', 'whatsapp', 1, 0],
  [50, 'PREPARING', 'demo_web', 11, 7],
  [51, 'CANCEL_REQUESTED', 'delivery', 17, 8, 'Item unavailable'],
  [52, 'COMPLETED', 'whatsapp', 38, 6],
  [53, 'NEW', 'delivery', 2, 0],
  [54, 'READY', 'demo_web', 18, 10],
  [55, 'ACCEPTED', 'counter', 4, 0],
  [56, 'COMPLETED', 'delivery', 45, 8],
];
const seedItems = [
  ['MENU_ITEM_001', 1], ['MENU_ITEM_006', 1],
  ['MENU_ITEM_002', 1], ['MENU_ITEM_007', 1],
  ['MENU_ITEM_003', 1], ['MENU_ITEM_008', 1],
  ['MENU_ITEM_001', 2], ['MENU_ITEM_004', 1],
  ['MENU_ITEM_006', 2],
  ['MENU_ITEM_002', 1], ['MENU_ITEM_009', 1],
  ['MENU_ITEM_001', 1], ['MENU_ITEM_005', 1],
  ['MENU_ITEM_003', 2], ['MENU_ITEM_006', 1],
  ['MENU_ITEM_002', 2], ['MENU_ITEM_008', 1],
];

function orderFromSeed(index: number, spec: typeof seededSpecs[number], now: number): DemoOrder {
  const [token, status, source, ageMinutes, prepMinutes, note] = spec;
  const created = now - ageMinutes * 60_000;
  const item = itemById.get(seedItems[index][0] as string) ?? menuItems[0];
  const quantity = seedItems[index][1] as number;
  const preparingAt = status === 'PREPARING' || status === 'CANCEL_REQUESTED'
    ? now - prepMinutes * 60_000
    : created + 2 * 60_000;
  const readyAt = preparingAt + prepMinutes * 60_000;
  const completedAt = readyAt + 3 * 60_000;
  return {
    id: `synthetic-order-${now}-${token}`,
    tokenNumber: `M${String(token).padStart(3, '0')}`,
    createdAt: new Date(created).toISOString(),
    updatedAt: new Date(created).toISOString(),
    revision: 0,
    priorityUpdatedAt: new Date(created).toISOString(),
    source,
    status,
    previousStatus: status === 'CANCEL_REQUESTED' ? 'PREPARING' : undefined,
    items: [{ menuItemId: item.id, name: item.name, quantity, unitPrice: item.price, subtotal: item.price * quantity, notes: note }],
    subtotal: item.price * quantity,
    total: item.price * quantity,
    acceptedAt: status === 'NEW' ? undefined : new Date(created + 2 * 60_000).toISOString(),
    preparationStartedAt: ['PREPARING', 'READY', 'COMPLETED', 'CANCEL_REQUESTED'].includes(status) ? new Date(preparingAt).toISOString() : undefined,
    readyAt: ['READY', 'COMPLETED'].includes(status) ? new Date(readyAt).toISOString() : undefined,
    completedAt: status === 'COMPLETED' ? new Date(completedAt).toISOString() : undefined,
    managerAcceptedBy: status === 'NEW' ? undefined : 'Demo Manager',
    priority: token === 43 || token === 51 ? 'high' : 'normal',
    dataStatus: 'DEMO',
    cancellationReason: status === 'CANCEL_REQUESTED' ? 'Item unavailable' : undefined,
    verificationStatus: 'DEMO_SYNTHETIC',
  };
}

function event(type: string, message: string, timestamp = new Date().toISOString(), extra: Partial<OperationsEvent> = {}): OperationsEvent {
  return { id: crypto.randomUUID(), type, message, timestamp, ...extra };
}

export function createSeedState(now = Date.now()): DemoOperationsState {
  const resetAt = new Date(now).toISOString();
  const orders = seededSpecs.map((spec, index) => orderFromSeed(index, spec, now));
  const invoiceSettings = defaultInvoiceSettings(resetAt);
  const availability: Availability = Object.fromEntries(menuItems.map(item => [item.id, { available: item.available !== false, updatedAt: resetAt }]));
  return {
    resetAt,
    orders,
    finance: createFinanceSeed(resetAt, orders.filter(order => order.status === 'COMPLETED')),
    invoices: orders.map(order => createInvoiceRecord(order, invoiceSettings)),
    invoiceSettings,
    availability,
    offer: { active: false, name: 'Sample Smash Combo · demo only', updatedAt: resetAt, engagements: 0 },
    prepTargetMinutes: 10,
    settingsUpdatedAt: resetAt,
    activity: [event('demo_seed_loaded', 'Loaded 16 illustrative demo orders.', resetAt)],
  };
}

export function mergeOperations(a: DemoOperationsState, b: DemoOperationsState): DemoOperationsState {
  if (a.resetAt !== b.resetAt) return a.resetAt > b.resetAt ? a : b;
  const orders = new Map(a.orders.map(order => [order.id, order]));
  b.orders.forEach(order => {
    const existing = orders.get(order.id);
    if (!existing) { orders.set(order.id, order); return; }
    const revisionA = existing.revision ?? 0;
    const revisionB = order.revision ?? 0;
    // A manager's direct cancellation wins a same-revision race; a Kitchen request
    // beats simultaneous preparation. A later manager decision increments the revision.
    const preferred = revisionB > revisionA ? order : revisionA > revisionB ? existing
      : existing.status === 'CANCELLED' && order.status !== 'CANCELLED' ? existing
        : order.status === 'CANCELLED' && existing.status !== 'CANCELLED' ? order
          : existing.status === 'CANCEL_REQUESTED' && order.status !== 'CANCEL_REQUESTED' ? existing
            : order.status === 'CANCEL_REQUESTED' && existing.status !== 'CANCEL_REQUESTED' ? order
              : order.updatedAt > existing.updatedAt ? order : existing.updatedAt > order.updatedAt ? existing
                : order.status > existing.status ? order : existing.status > order.status ? existing
                  : (order.cancellationReason ?? '') > (existing.cancellationReason ?? '') ? order : existing;
    const orderPriorityAt = order.priorityUpdatedAt ?? order.createdAt;
    const existingPriorityAt = existing.priorityUpdatedAt ?? existing.createdAt;
    const prioritySource = orderPriorityAt > existingPriorityAt ? order : existingPriorityAt > orderPriorityAt ? existing
      : order.priority === 'high' ? order : existing;
    orders.set(order.id, { ...preferred, priority: prioritySource.priority, priorityUpdatedAt: prioritySource.priorityUpdatedAt ?? prioritySource.createdAt });
  });
  const invoiceSettingsA = normalizeInvoiceSettings(a.invoiceSettings, a.resetAt);
  const invoiceSettingsB = normalizeInvoiceSettings(b.invoiceSettings, b.resetAt);
  const invoiceSettings = invoiceSettingsB.updatedAt > invoiceSettingsA.updatedAt ? invoiceSettingsB : invoiceSettingsA;
  const mergedOrders = [...orders.values()].sort((x, y) => x.tokenNumber.localeCompare(y.tokenNumber));
  const invoices = ensureOrderInvoices(mergedOrders, mergeInvoiceRecords(a.invoices || [], b.invoices || []), invoiceSettings);
  const availability: Availability = { ...a.availability };
  Object.entries(b.availability).forEach(([id, entry]) => {
    if (!availability[id] || entry.updatedAt > availability[id].updatedAt ||
      (entry.updatedAt === availability[id].updatedAt && !entry.available)) availability[id] = entry;
  });
  const activity = new Map([...a.activity, ...b.activity].map(entry => [entry.id, entry]));
  return {
    resetAt: a.resetAt,
    orders: mergedOrders,
    finance: mergeFinance(a.finance, b.finance) || a.finance,
    invoices,
    invoiceSettings,
    availability,
    offer: b.offer.updatedAt > a.offer.updatedAt ? b.offer : a.offer.updatedAt > b.offer.updatedAt ? a.offer
      : b.offer.active === a.offer.active ? a.offer : b.offer.active ? a.offer : b.offer,
    prepTargetMinutes: b.settingsUpdatedAt > a.settingsUpdatedAt ? b.prepTargetMinutes : a.settingsUpdatedAt > b.settingsUpdatedAt
      ? a.prepTargetMinutes : Math.min(a.prepTargetMinutes, b.prepTargetMinutes),
    settingsUpdatedAt: b.settingsUpdatedAt >= a.settingsUpdatedAt ? b.settingsUpdatedAt : a.settingsUpdatedAt,
    activity: [...activity.values()].sort((x, y) => y.timestamp.localeCompare(x.timestamp)).slice(0, 300),
  };
}

function readStored(): DemoOperationsState | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || 'null') as Partial<DemoOperationsState> | null;
    if (!parsed || !Array.isArray(parsed.orders) || !parsed.availability || !Array.isArray(parsed.activity)) return null;
    const resetAt = parsed.resetAt || new Date().toISOString();
    const invoiceSettings = normalizeInvoiceSettings(parsed.invoiceSettings, resetAt);
    const savedInvoices = Array.isArray(parsed.invoices)
      ? parsed.invoices.filter(invoice => invoice && typeof invoice.orderId === 'string' && typeof invoice.invoiceNumber === 'string' && Array.isArray(invoice.items))
      : [];
    const orders = parsed.orders as DemoOrder[];
    const finance = parsed.finance?.version === 1 && Array.isArray(parsed.finance.purchases) && Array.isArray(parsed.finance.sales)
      ? parsed.finance
      : createFinanceSeed(resetAt, orders.filter(order => order.status === 'COMPLETED'));
    const migrated: DemoOperationsState = {
      ...(parsed as DemoOperationsState),
      resetAt,
      orders,
      finance,
      invoiceSettings,
      invoices: ensureOrderInvoices(orders, savedInvoices, invoiceSettings),
    };
    if (!Array.isArray(parsed.invoices) || !parsed.invoiceSettings || parsed.finance !== finance) {
      try { localStorage.setItem(storageKey, JSON.stringify(migrated)); } catch { /* migrated data remains usable in memory */ }
    }
    return migrated;
  } catch { return null; }
}

function initialState(): DemoOperationsState {
  const saved = readStored();
  if (saved) return saved;
  const seeded = createSeedState();
  try { localStorage.setItem(storageKey, JSON.stringify(seeded)); } catch { /* the current tab can still use this in-memory demo */ }
  return seeded;
}

function minutesSince(timestamp?: string, now = Date.now()): number {
  return timestamp ? Math.max(0, Math.floor((now - Date.parse(timestamp)) / 60_000)) : 0;
}
export function orderAgeMinutes(order: DemoOrder, now = Date.now()): number {
  return minutesSince(order.createdAt, now);
}
export function isActiveOrder(order: DemoOrder): boolean {
  return !['COMPLETED', 'CANCELLED'].includes(order.status);
}
export function operationalMetrics(state: DemoOperationsState, now = Date.now()) {
  const active = state.orders.filter(isActiveOrder);
  const queue = active.filter(order => order.status !== 'CANCEL_REQUESTED');
  const waiting = active.filter(order => order.status === 'NEW' || order.status === 'PLACED' || order.status === 'ACCEPTED');
  const preparing = active.filter(order => order.status === 'PREPARING');
  const ready = active.filter(order => order.status === 'READY');
  const prepDurations = state.orders.flatMap(order => {
    if (!order.preparationStartedAt) return [];
    const end = order.readyAt || (order.status === 'PREPARING' ? new Date(now).toISOString() : undefined);
    return end ? [Math.max(0, (Date.parse(end) - Date.parse(order.preparationStartedAt)) / 60_000)] : [];
  });
  const averagePrepMinutes = prepDurations.length ? Math.round(prepDurations.reduce((sum, value) => sum + value, 0) / prepDurations.length) : 0;
  const longestWaitMinutes = active.length ? Math.max(...active.map(order => orderAgeMinutes(order, now))) : 0;
  const activeItems = queue.reduce((sum, order) => sum + order.items.reduce((lineSum, line) => lineSum + line.quantity, 0), 0);
  const load: 'LOW' | 'NORMAL' | 'BUSY' | 'VERY BUSY' =
    active.length >= 9 || longestWaitMinutes >= 15 ? 'VERY BUSY'
      : active.length >= 6 || activeItems >= 10 || longestWaitMinutes >= state.prepTargetMinutes ? 'BUSY'
        : active.length >= 3 || activeItems >= 5 ? 'NORMAL' : 'LOW';
  const itemsInQueue = new Map<string, { name: string; quantity: number }>();
  queue.forEach(order => order.items.forEach(line => {
    const item = itemsInQueue.get(line.menuItemId);
    itemsInQueue.set(line.menuItemId, { name: line.name, quantity: (item?.quantity ?? 0) + line.quantity });
  }));
  return {
    activeOrders: active.length,
    waitingOrders: waiting.length,
    preparingOrders: preparing.length,
    readyOrders: ready.length,
    cancellationRequests: state.orders.filter(order => order.status === 'CANCEL_REQUESTED').length,
    completedOrders: state.orders.filter(order => order.status === 'COMPLETED').length,
    cancelledOrders: state.orders.filter(order => order.status === 'CANCELLED').length,
    averagePrepMinutes,
    longestWaitMinutes,
    activeItems,
    load,
    itemsInQueue: [...itemsInQueue.values()].sort((x, y) => y.quantity - x.quantity),
  };
}

export function websiteOrderMetrics(state: DemoOperationsState) {
  const orders = state.orders.filter(order => order.source === 'website');
  const completed = orders.filter(order => order.status === 'COMPLETED');
  return {
    totalOrders: orders.length,
    awaitingManager: orders.filter(order => order.status === 'PLACED' || order.status === 'NEW').length,
    kitchenQueue: orders.filter(order => ['ACCEPTED', 'PREPARING', 'READY'].includes(order.status)).length,
    completedOrders: completed.length,
    completedValue: completed.reduce((sum, order) => sum + order.total, 0),
  };
}

export function websiteOrderInsights(state: DemoOperationsState) {
  const completed = state.orders.filter(order => order.source === 'website' && order.status === 'COMPLETED');
  const productRows = new Map<string, {
    menuItemId: string; name: string; units: number; orderCount: number; demoValue: number;
  }>();
  for (const order of completed) {
    for (const line of order.items) {
      const current = productRows.get(line.menuItemId);
      const item = itemById.get(line.menuItemId);
      const lineValue = line.subtotal ?? (line.unitPrice ?? item?.price ?? 0) * line.quantity;
      productRows.set(line.menuItemId, {
        menuItemId: line.menuItemId,
        name: line.name,
        units: (current?.units ?? 0) + line.quantity,
        orderCount: (current?.orderCount ?? 0) + 1,
        demoValue: (current?.demoValue ?? 0) + lineValue,
      });
    }
  }
  const averageMinutes = (values: number[]) => values.length
    ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
    : null;
  const prepMinutes = completed.flatMap(order => order.preparationStartedAt && order.readyAt
    ? [Math.max(0, (Date.parse(order.readyAt) - Date.parse(order.preparationStartedAt)) / 60_000)]
    : []);
  const fulfillmentMinutes = completed.flatMap(order => order.completedAt
    ? [Math.max(0, (Date.parse(order.completedAt) - Date.parse(order.createdAt)) / 60_000)]
    : []);
  const completedValue = completed.reduce((sum, order) => sum + order.total, 0);
  return {
    completedUnits: completed.reduce((sum, order) => sum + order.items.reduce((itemSum, line) => itemSum + line.quantity, 0), 0),
    averageOrderValue: completed.length ? completedValue / completed.length : null,
    averagePrepMinutes: averageMinutes(prepMinutes),
    averageFulfillmentMinutes: averageMinutes(fulfillmentMinutes),
    products: [...productRows.values()].sort((a, b) => b.units - a.units || a.name.localeCompare(b.name)),
  };
}

export const statusAnalyticsEvent: Record<OrderStatus, string> = {
  NEW: 'demo_order_created',
  PLACED: 'website_order_placed',
  ACCEPTED: 'manager_order_accepted',
  PREPARING: 'kitchen_preparation_started',
  READY: 'kitchen_order_ready',
  COMPLETED: 'manager_order_completed',
  CANCEL_REQUESTED: 'kitchen_cancel_requested',
  CANCELLED: 'manager_order_cancelled',
};

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['ACCEPTED', 'CANCEL_REQUESTED', 'CANCELLED'],
  PLACED: ['ACCEPTED', 'CANCEL_REQUESTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCEL_REQUESTED', 'CANCELLED'],
  PREPARING: ['READY', 'CANCEL_REQUESTED', 'CANCELLED'],
  READY: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCEL_REQUESTED: [],
  CANCELLED: [],
};

export function applyOrderStatus(current: DemoOperationsState, orderId: string, status: OrderStatus, reason?: string, timestamp = new Date().toISOString()): DemoOperationsState {
  const found = current.orders.find(order => order.id === orderId);
  if (!found || !allowedTransitions[found.status].includes(status)) return current;
  const updated: DemoOrder = { ...found, status, updatedAt: timestamp, revision: (found.revision ?? 0) + 1 };
  if (status === 'ACCEPTED' && !updated.acceptedAt) {
    updated.acceptedAt = timestamp;
    updated.managerAcceptedBy = 'Demo Manager';
  }
  if (status === 'PREPARING' && !updated.preparationStartedAt) updated.preparationStartedAt = timestamp;
  if (status === 'READY') updated.readyAt = timestamp;
  if (status === 'COMPLETED') updated.completedAt = timestamp;
  if (status === 'CANCEL_REQUESTED') {
    updated.previousStatus = found.status;
    updated.cancellationReason = reason || 'Unable to fulfill';
  }
  if (status === 'CANCELLED') updated.cancellationReason = reason || found.cancellationReason;
  if (status !== 'CANCEL_REQUESTED' && status !== 'CANCELLED') {
    updated.previousStatus = undefined;
    updated.cancellationReason = undefined;
  }
  const message = status === 'CANCEL_REQUESTED' ? `${found.tokenNumber} cancellation requested`
    : status === 'CANCELLED' ? `${found.tokenNumber} cancelled`
      : `${found.tokenNumber} moved to ${status.replaceAll('_', ' ').toLowerCase()}`;
  const finance = status === 'COMPLETED' ? recordCompletedSale(current.finance, updated) : current.finance;
  const invoices = syncInvoiceForOrder(current.invoices || [], updated, current.invoiceSettings);
  return {
    ...current,
    orders: current.orders.map(order => order.id === orderId ? updated : order),
    finance,
    invoices,
    activity: [event(`order_${status.toLowerCase()}`, message, timestamp, { orderId, tokenNumber: found.tokenNumber, details: status === 'CANCEL_REQUESTED' ? reason : undefined }), ...current.activity].slice(0, 300),
  };
}

export function decideCancellation(current: DemoOperationsState, orderId: string, approved: boolean, timestamp = new Date().toISOString()): DemoOperationsState {
  const order = current.orders.find(item => item.id === orderId);
  if (!order || order.status !== 'CANCEL_REQUESTED') return current;
  const status: OrderStatus = approved ? 'CANCELLED' : order.previousStatus || 'NEW';
  const resolved: DemoOrder = {
    ...order, status, updatedAt: timestamp, revision: (order.revision ?? 0) + 1,
    previousStatus: undefined,
    cancellationReason: approved ? order.cancellationReason : undefined,
  };
  const type = approved ? 'manager_cancel_approved' : 'manager_cancel_denied';
  const invoices = syncInvoiceForOrder(current.invoices || [], resolved, current.invoiceSettings);
  return {
    ...current,
    orders: current.orders.map(item => item.id === orderId ? resolved : item),
    invoices,
    activity: [event(type, `${order.tokenNumber} cancellation request ${approved ? 'approved' : 'denied'}.`, timestamp, { orderId, tokenNumber: order.tokenNumber, details: order.cancellationReason }), ...current.activity].slice(0, 300),
  };
}

export function changeAvailability(current: DemoOperationsState, itemId: string, available: boolean, timestamp = new Date().toISOString()): DemoOperationsState {
  const item = itemById.get(itemId);
  if (!item || current.availability[itemId]?.available === available) return current;
  return {
    ...current,
    availability: { ...current.availability, [itemId]: { available, updatedAt: timestamp } },
    activity: [event(available ? 'menu_item_enabled' : 'menu_item_disabled', `${item.name} marked ${available ? 'available' : 'unavailable'}.`, timestamp), ...current.activity].slice(0, 300),
  };
}

export type WebsiteOrderInput = {
  items: Array<{ menuItemId: string; quantity: number }>;
  customerName?: string;
  orderType: OrderType;
  tableInfo?: string;
  notes?: string;
  discount?: number;
  couponCode?: string;
};

export function createWebsiteOrderRecord(
  current: DemoOperationsState,
  input: WebsiteOrderInput,
  timestamp = new Date().toISOString(),
): DemoOrder {
  if (!Array.isArray(input.items) || input.items.length === 0) throw new Error('Add at least one menu item before placing the order.');
  if (input.orderType !== 'pickup' && input.orderType !== 'dine_in') throw new Error('Choose pickup or dine-in.');
  const quantities = new Map<string, number>();
  for (const line of input.items) {
    if (!line || typeof line.menuItemId !== 'string') throw new Error('A cart item is no longer valid.');
    const item = itemById.get(line.menuItemId);
    if (!item) throw new Error('A cart item is no longer on the menu.');
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0 || line.quantity > 20) {
      throw new Error(`Choose a quantity from 1 to 20 for ${item.name}.`);
    }
    if (current.availability[item.id]?.available === false) throw new Error(`${item.name} is currently unavailable. Remove it or choose another item.`);
    quantities.set(item.id, (quantities.get(item.id) ?? 0) + line.quantity);
  }
  if ([...quantities.values()].some(quantity => quantity > 20)) throw new Error('A menu item cannot exceed 20 per order.');

  const items = [...quantities.entries()].map(([menuItemId, quantity]) => {
    const item = itemById.get(menuItemId)!;
    const subtotal = item.price * quantity;
    return { menuItemId, name: item.name, quantity, unitPrice: item.price, subtotal };
  });
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  if (!Number.isFinite(subtotal) || subtotal <= 0) throw new Error('The order total could not be calculated.');
  const discount = input.discount ?? 0;
  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal || Math.abs(discount * 100 - Math.round(discount * 100)) > 0.001) {
    throw new Error('The coupon discount is not valid for this order.');
  }
  const couponCode = input.couponCode?.trim().toUpperCase();
  if (discount > 0 && (!couponCode || couponCode.length < 3 || couponCode.length > 32)) {
    throw new Error('Apply a valid coupon code before placing this order.');
  }
  const taxLines = calculateInvoiceTax(subtotal, discount, current.invoiceSettings);
  const taxTotal = taxLines.reduce((sum, line) => sum + line.amount, 0);

  const highestToken = Math.max(40, ...current.orders.map(order => Number(order.tokenNumber.match(/^M(\d+)/)?.[1]) || 0));
  const tokenSequence = highestToken + 1;
  const tokenNumber = `M${String(tokenSequence).padStart(3, '0')}`;
  const customerName = input.customerName?.trim().slice(0, 60) || 'Guest';
  const tableInfo = input.orderType === 'dine_in' ? input.tableInfo?.trim().slice(0, 40) || undefined : undefined;
  const notes = input.notes?.trim().slice(0, 300) || undefined;

  return {
    id: `ORD-DEMO-${String(tokenSequence).padStart(4, '0')}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    tokenNumber,
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: 0,
    priorityUpdatedAt: timestamp,
    source: 'website',
    orderType: input.orderType,
    customerName,
    tableInfo,
    status: 'PLACED',
    items,
    subtotal,
    ...(discount > 0 ? { discount, couponCode } : {}),
    ...(taxLines.length ? { taxLines } : {}),
    total: Math.round((subtotal - discount + taxTotal + Number.EPSILON) * 100) / 100,
    notes,
    priority: 'normal',
    dataStatus: 'DEMO',
    verificationStatus: 'DEMO_WEBSITE',
  };
}

export function appendWebsiteOrder(current: DemoOperationsState, order: DemoOrder, timestamp = order.createdAt): DemoOperationsState {
  return {
    ...current,
    orders: [...current.orders, order],
    invoices: syncInvoiceForOrder(current.invoices || [], order, current.invoiceSettings),
    activity: [event('website_order_placed', `${order.tokenNumber} placed from the website.`, timestamp, {
      orderId: order.id, tokenNumber: order.tokenNumber, details: `${order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')} · ${order.orderType === 'dine_in' ? 'Dine-in' : 'Pickup'}`,
    }), ...current.activity].slice(0, 300),
  };
}

export function createGeneratedOrder(current: DemoOperationsState, timestamp = new Date().toISOString(), random = Math.random): DemoOrder | null {
  const available = menuItems.filter(item => current.availability[item.id]?.available !== false);
  if (!available.length) return null;
  const token = Math.max(40, ...current.orders.map(item => Number(item.tokenNumber.match(/^M(\d+)/)?.[1]) || 0)) + 1;
  const first = available[Math.floor(random() * available.length)];
  const others = available.filter(item => item.id !== first.id);
  const second = others[Math.floor(random() * others.length)];
  const lines = [{ menuItemId: first.id, name: first.name, quantity: 1 + Math.floor(random() * 2) }];
  if (second && random() > 0.5) lines.push({ menuItemId: second.id, name: second.name, quantity: 1 });
  const subtotal = lines.reduce((sum, line) => sum + (itemById.get(line.menuItemId)?.price ?? 0) * line.quantity, 0);
  const taxLines = calculateInvoiceTax(subtotal, 0, current.invoiceSettings);
  const taxTotal = taxLines.reduce((sum, line) => sum + line.amount, 0);
  return {
    id: crypto.randomUUID(), tokenNumber: `M${String(token).padStart(3, '0')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    createdAt: timestamp, updatedAt: timestamp, revision: 0, priorityUpdatedAt: timestamp, source: 'demo_web', status: 'NEW',
    items: lines.map(line => {
      const item = itemById.get(line.menuItemId)!;
      return { ...line, unitPrice: item.price, subtotal: item.price * line.quantity };
    }),
    subtotal,
    ...(taxLines.length ? { taxLines } : {}),
    total: Math.round((subtotal + taxTotal + Number.EPSILON) * 100) / 100,
    priority: 'normal', dataStatus: 'DEMO', verificationStatus: 'DEMO_SYNTHETIC',
  };
}

export function appendGeneratedOrder(current: DemoOperationsState, order: DemoOrder, timestamp = order.createdAt): DemoOperationsState {
  return {
    ...current,
    orders: [...current.orders, order],
    invoices: syncInvoiceForOrder(current.invoices || [], order, current.invoiceSettings),
    activity: [event('demo_order_created', `${order.tokenNumber} created as a synthetic demo order.`, timestamp, { orderId: order.id, tokenNumber: order.tokenNumber }), ...current.activity].slice(0, 300),
  };
}

type OperationsApi = {
  state: DemoOperationsState;
  finance: FinanceState;
  metrics: ReturnType<typeof operationalMetrics>;
  isAvailable: (itemId: string) => boolean;
  setOrderStatus: (orderId: string, status: OrderStatus, reason?: string) => void;
  resolveCancellation: (orderId: string, approved: boolean) => void;
  setPriority: (orderId: string, priority: 'normal' | 'high') => void;
  setItemAvailable: (itemId: string, available: boolean) => void;
  setOfferActive: (active: boolean) => void;
  setPrepTargetMinutes: (minutes: number) => void;
  updateInvoiceSettings: (input: InvoiceSettingsInput) => void;
  generateOrder: () => DemoOrder | null;
  createWebsiteOrder: (input: WebsiteOrderInput) => DemoOrder;
  addPurchase: (input: Parameters<typeof addPurchase>[1]) => void;
  addInvestment: (input: Parameters<typeof addInvestment>[1]) => void;
  addExpense: (input: Parameters<typeof addExpense>[1]) => void;
  updatePurchase: (purchaseId: string, input: Parameters<typeof addPurchase>[1]) => void;
  deletePurchase: (purchaseId: string) => void;
  updateExpense: (expenseId: string, input: Parameters<typeof addExpense>[1]) => void;
  deleteExpense: (expenseId: string) => void;
  recordWastage: (input: Parameters<typeof recordWastage>[1]) => void;
  updateWastage: (wastageId: string, input: Parameters<typeof recordWastage>[1]) => void;
  deleteWastage: (wastageId: string) => void;
  adjustStock: (input: Parameters<typeof adjustStock>[1]) => void;
  updateInventorySettings: (itemId: string, reorderLevel: number) => void;
  saveRecipe: (menuItemId: string, components: Parameters<typeof saveRecipe>[2]) => void;
  resetDemo: () => void;
};
const OperationsContext = createContext<OperationsApi | null>(null);

export function OperationsProvider({ children }: { children: ReactNode }) {
  const { products: liveProducts, demo } = useCatalog();
  const [state, setState] = useState(initialState);
  const stateRef = useRef(state);
  const [channel] = useState(() => typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channelKey) : null);
  const { track, clearEvents } = useAnalytics();
  const commit = useCallback((update: (current: DemoOperationsState) => DemoOperationsState) => {
    const current = readStored();
    const base = current ? mergeOperations(stateRef.current, current) : stateRef.current;
    const next = update(base);
    stateRef.current = next;
    setState(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* this tab retains its in-memory state */ }
    channel?.postMessage(next);
  }, [channel]);

  useEffect(() => {
    const onMessage = (message: MessageEvent<DemoOperationsState>) => {
      const remote = message.data;
      if (!remote || !Array.isArray(remote.orders) || !remote.availability) return;
      const stored = readStored();
      const merged = mergeOperations(mergeOperations(stateRef.current, stored ?? stateRef.current), remote);
      stateRef.current = merged;
      setState(merged);
      try { localStorage.setItem(storageKey, JSON.stringify(merged)); } catch { /* keep the merged tab state */ }
    };
    const onStorage = (storage: StorageEvent) => {
      if (storage.key !== storageKey) return;
      const remote = readStored();
      if (!remote) return;
      const merged = mergeOperations(stateRef.current, remote);
      stateRef.current = merged;
      setState(merged);
      try {
        if (JSON.stringify(remote) !== JSON.stringify(merged)) localStorage.setItem(storageKey, JSON.stringify(merged));
      } catch { /* the merged in-memory view remains available */ }
    };
    channel?.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);
    return () => {
      channel?.removeEventListener('message', onMessage);
      channel?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [channel]);

  const setOrderStatus = useCallback((orderId: string, status: OrderStatus, reason?: string) => {
    const timestamp = new Date().toISOString();
    let target: DemoOrder | undefined;
    commit(current => {
      const next = applyOrderStatus(current, orderId, status, reason, timestamp);
      if (next !== current) target = current.orders.find(order => order.id === orderId);
      return next;
    });
    if (!target) return;
    track(statusAnalyticsEvent[status], { orderToken: target.tokenNumber, source: target.source, reason });
  }, [commit, track]);

  const resolveCancellation = useCallback((orderId: string, approved: boolean) => {
    const timestamp = new Date().toISOString();
    let tokenNumber = '';
    commit(current => {
      const next = decideCancellation(current, orderId, approved, timestamp);
      if (next !== current) tokenNumber = current.orders.find(item => item.id === orderId)?.tokenNumber || '';
      return next;
    });
    if (tokenNumber) track(approved ? 'manager_cancel_approved' : 'manager_cancel_denied', { orderToken: tokenNumber });
  }, [commit, track]);

  const setPriority = useCallback((orderId: string, priority: 'normal' | 'high') => {
    const timestamp = new Date().toISOString();
    commit(current => {
      const order = current.orders.find(item => item.id === orderId);
      if (!order || order.priority === priority) return current;
      return {
        ...current,
        orders: current.orders.map(item => item.id === orderId ? { ...item, priority, priorityUpdatedAt: timestamp, updatedAt: timestamp } : item),
        activity: [event('order_priority_changed', `${order.tokenNumber} priority set to ${priority}.`, timestamp, { orderId, tokenNumber: order.tokenNumber }), ...current.activity].slice(0, 300),
      };
    });
    track('manager_order_priority_changed', { orderId, priority });
  }, [commit, track]);

  const setItemAvailable = useCallback((itemId: string, available: boolean) => {
    const item = itemById.get(itemId);
    if (!item || stateRef.current.availability[itemId]?.available === available) return;
    const timestamp = new Date().toISOString();
    commit(current => changeAvailability(current, itemId, available, timestamp));
    track(available ? 'menu_item_enabled' : 'menu_item_disabled', { productId: itemId, productName: item.name });
  }, [commit, track]);

  const setOfferActive = useCallback((active: boolean) => {
    const timestamp = new Date().toISOString();
    commit(current => ({
      ...current,
      offer: { ...current.offer, active, updatedAt: timestamp },
      activity: [event(active ? 'demo_offer_enabled' : 'demo_offer_disabled', `Sample demo offer ${active ? 'enabled' : 'disabled'}.`, timestamp), ...current.activity].slice(0, 300),
    }));
    track(active ? 'demo_offer_enabled' : 'demo_offer_disabled', { offerId: 'DEMO_OFFER_001' });
  }, [commit, track]);

  const setPrepTargetMinutes = useCallback((minutes: number) => {
    const value = Math.min(30, Math.max(5, Math.round(minutes)));
    const timestamp = new Date().toISOString();
    commit(current => ({ ...current, prepTargetMinutes: value, settingsUpdatedAt: timestamp }));
  }, [commit]);

  const saveInvoiceConfiguration = useCallback((input: InvoiceSettingsInput) => {
    const timestamp = new Date().toISOString();
    commit(current => ({
      ...current,
      invoiceSettings: saveInvoiceSettings(current.invoiceSettings, input, timestamp),
    }));
  }, [commit]);

  const generateOrder = useCallback(() => {
    const timestamp = new Date().toISOString();
    let order: DemoOrder | null = null;
    commit(current => {
      order = createGeneratedOrder(current, timestamp);
      return order ? appendGeneratedOrder(current, order, timestamp) : current;
    });
    if (order) track('demo_order_created', { orderToken: (order as DemoOrder).tokenNumber, productIds: (order as DemoOrder).items.map(line => line.menuItemId), source: 'demo_web' });
    return order;
  }, [commit, track]);

  const createWebsiteOrder = useCallback((input: WebsiteOrderInput) => {
    const timestamp = new Date().toISOString();
    let created: DemoOrder | undefined;
    commit(current => {
      created = createWebsiteOrderRecord(current, input, timestamp);
      return appendWebsiteOrder(current, created, timestamp);
    });
    if (!created) throw new Error('The order could not be created.');
    track('website_order_placed', {
      orderId: created.id,
      orderToken: created.tokenNumber,
      productIds: created.items.map(item => item.menuItemId),
      lineItems: created.items.map(item => ({ productId: item.menuItemId, quantity: item.quantity })),
      source: 'website',
      total: created.total,
    });
    return created;
  }, [commit, track]);

  const recordPurchase = useCallback((input: Parameters<typeof addPurchase>[1]) => {
    commit(current => ({ ...current, finance: addPurchase(current.finance, input) }));
  }, [commit]);

  const recordInvestment = useCallback((input: Parameters<typeof addInvestment>[1]) => {
    commit(current => ({ ...current, finance: addInvestment(current.finance, input) }));
  }, [commit]);

  const recordExpense = useCallback((input: Parameters<typeof addExpense>[1]) => {
    commit(current => ({ ...current, finance: addExpense(current.finance, input) }));
  }, [commit]);

  const editPurchase = useCallback((purchaseId: string, input: Parameters<typeof addPurchase>[1]) => {
    commit(current => ({ ...current, finance: updatePurchase(current.finance, purchaseId, input) }));
  }, [commit]);

  const removePurchase = useCallback((purchaseId: string) => {
    commit(current => ({ ...current, finance: deletePurchase(current.finance, purchaseId) }));
  }, [commit]);

  const editExpense = useCallback((expenseId: string, input: Parameters<typeof addExpense>[1]) => {
    commit(current => ({ ...current, finance: updateExpense(current.finance, expenseId, input) }));
  }, [commit]);

  const removeExpense = useCallback((expenseId: string) => {
    commit(current => ({ ...current, finance: deleteExpense(current.finance, expenseId) }));
  }, [commit]);

  const recordStockWastage = useCallback((input: Parameters<typeof recordWastage>[1]) => {
    commit(current => ({ ...current, finance: recordWastage(current.finance, input) }));
  }, [commit]);

  const editStockWastage = useCallback((wastageId: string, input: Parameters<typeof recordWastage>[1]) => {
    commit(current => ({ ...current, finance: updateWastage(current.finance, wastageId, input) }));
  }, [commit]);

  const removeStockWastage = useCallback((wastageId: string) => {
    commit(current => ({ ...current, finance: deleteWastage(current.finance, wastageId) }));
  }, [commit]);

  const recordStockAdjustment = useCallback((input: Parameters<typeof adjustStock>[1]) => {
    commit(current => ({ ...current, finance: adjustStock(current.finance, input) }));
  }, [commit]);

  const setInventorySettings = useCallback((itemId: string, reorderLevel: number) => {
    commit(current => ({ ...current, finance: updateInventorySettings(current.finance, itemId, reorderLevel) }));
  }, [commit]);

  const setProductRecipe = useCallback((menuItemId: string, components: Parameters<typeof saveRecipe>[2]) => {
    commit(current => ({ ...current, finance: saveRecipe(current.finance, menuItemId, components) }));
  }, [commit]);

  const resetDemo = useCallback(() => {
    const stored = readStored();
    const reset = createSeedState(Math.max(Date.now(), Date.parse(stateRef.current.resetAt) + 1, stored ? Date.parse(stored.resetAt) + 1 : 0));
    stateRef.current = reset;
    setState(reset);
    try { localStorage.setItem(storageKey, JSON.stringify(reset)); } catch { /* seeded state remains usable in this tab */ }
    channel?.postMessage(reset);
    clearEvents();
    track('demo_operations_reset', {});
  }, [channel, clearEvents, track]);

  const value = useMemo<OperationsApi>(() => ({
    state, finance: state.finance, metrics: operationalMetrics(state),
    isAvailable: itemId => liveProducts.some(item => item.id === itemId && item.available !== false) && (!demo || state.availability[itemId]?.available !== false),
    setOrderStatus, resolveCancellation, setPriority, setItemAvailable, setOfferActive, setPrepTargetMinutes, updateInvoiceSettings: saveInvoiceConfiguration, generateOrder, createWebsiteOrder,
    addPurchase: recordPurchase, addInvestment: recordInvestment, addExpense: recordExpense,
    updatePurchase: editPurchase, deletePurchase: removePurchase,
    updateExpense: editExpense, deleteExpense: removeExpense,
    recordWastage: recordStockWastage, updateWastage: editStockWastage, deleteWastage: removeStockWastage,
    adjustStock: recordStockAdjustment,
    updateInventorySettings: setInventorySettings, saveRecipe: setProductRecipe, resetDemo,
  }), [state, liveProducts, demo, setOrderStatus, resolveCancellation, setPriority, setItemAvailable, setOfferActive, setPrepTargetMinutes, generateOrder, createWebsiteOrder, recordPurchase, recordInvestment, recordExpense, editPurchase, removePurchase, editExpense, removeExpense, recordStockWastage, editStockWastage, removeStockWastage, recordStockAdjustment, setInventorySettings, setProductRecipe, resetDemo]);
  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}

export function useOperations(): OperationsApi {
  const value = useContext(OperationsContext);
  if (!value) throw new Error('OperationsProvider is required');
  return value;
}
