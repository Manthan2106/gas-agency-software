import type { DemoOrder } from './operations';

export type InvoicePrintFormat = 'a4' | '80mm' | '58mm';
export type InvoiceStatus = 'RECEIPT' | 'FINAL' | 'CANCELLED';
export type InvoiceTaxKey = 'cgst' | 'sgst' | 'igst' | 'other';
export type InvoiceTaxRates = Record<InvoiceTaxKey, number>;
export type InvoiceTaxLine = { name: string; rate: number; amount: number };
export type InvoiceSettings = {
  updatedAt: string;
  restaurantName: string;
  legalBusinessName: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  fssaiNumber: string;
  invoicePrefix: string;
  invoiceFooter: string;
  taxEnabled: boolean;
  taxRates: InvoiceTaxRates;
  defaultPrintFormat: InvoicePrintFormat;
  logoDataUrl?: string;
};
export type InvoiceSettingsInput = Omit<InvoiceSettings, 'updatedAt'>;
export type InvoiceCharge = { label: string; amount: number };
export type InvoiceItemSnapshot = {
  menuItemId?: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  notes?: string;
};
export type InvoiceBusinessSnapshot = Pick<InvoiceSettings,
  'restaurantName' | 'legalBusinessName' | 'address' | 'phone' | 'email' | 'gstin' | 'fssaiNumber' | 'invoicePrefix' | 'invoiceFooter' | 'logoDataUrl'
>;
export type InvoiceRecord = {
  id: string;
  invoiceNumber: string;
  orderId: string;
  tokenNumber: string;
  status: InvoiceStatus;
  createdAt: string;
  finalizedAt?: string;
  orderCreatedAt: string;
  orderCompletedAt?: string;
  source: string;
  orderType?: string;
  customerName?: string;
  tableInfo?: string;
  orderNotes?: string;
  business: InvoiceBusinessSnapshot;
  items: InvoiceItemSnapshot[];
  subtotal: number;
  discount: number;
  taxLines: InvoiceTaxLine[];
  deliveryCharge?: number;
  otherCharges: InvoiceCharge[];
  total: number;
  paymentStatus: 'Not Recorded';
};

const taxNames: Record<InvoiceTaxKey, string> = {
  cgst: 'CGST', sgst: 'SGST', igst: 'IGST', other: 'Other tax',
};
const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function invoiceMoney(value: number): string {
  const amount = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function defaultInvoiceSettings(updatedAt = new Date().toISOString()): InvoiceSettings {
  return {
    updatedAt,
    restaurantName: "Monty's Burger",
    legalBusinessName: '',
    address: '',
    phone: '',
    email: '',
    gstin: '',
    fssaiNumber: '',
    invoicePrefix: 'MB',
    invoiceFooter: "Thank you for ordering from Monty's Burger.",
    taxEnabled: false,
    taxRates: { cgst: 0, sgst: 0, igst: 0, other: 0 },
    defaultPrintFormat: '80mm',
  };
}

export function normalizeInvoiceSettings(value: unknown, updatedAt = new Date().toISOString()): InvoiceSettings {
  const defaults = defaultInvoiceSettings(updatedAt);
  if (!value || typeof value !== 'object') return defaults;
  const raw = value as Partial<InvoiceSettings>;
  const rawRates = raw.taxRates && typeof raw.taxRates === 'object' ? raw.taxRates : defaults.taxRates;
  const taxRates = Object.fromEntries((Object.keys(taxNames) as InvoiceTaxKey[]).map(key => {
    const rate = Number(rawRates[key]);
    return [key, Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : 0];
  })) as InvoiceTaxRates;
  const format = raw.defaultPrintFormat;
  const prefix = typeof raw.invoicePrefix === 'string' ? raw.invoicePrefix.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 8) : defaults.invoicePrefix;
  return {
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : updatedAt,
    restaurantName: typeof raw.restaurantName === 'string' && raw.restaurantName.trim() ? raw.restaurantName.trim().slice(0, 100) : defaults.restaurantName,
    legalBusinessName: typeof raw.legalBusinessName === 'string' ? raw.legalBusinessName.trim().slice(0, 120) : '',
    address: typeof raw.address === 'string' ? raw.address.trim().slice(0, 300) : '',
    phone: typeof raw.phone === 'string' ? raw.phone.trim().slice(0, 40) : '',
    email: typeof raw.email === 'string' ? raw.email.trim().slice(0, 120) : '',
    gstin: typeof raw.gstin === 'string' ? raw.gstin.trim().slice(0, 40) : '',
    fssaiNumber: typeof raw.fssaiNumber === 'string' ? raw.fssaiNumber.trim().slice(0, 40) : '',
    invoicePrefix: prefix || defaults.invoicePrefix,
    invoiceFooter: typeof raw.invoiceFooter === 'string' ? raw.invoiceFooter.trim().slice(0, 240) : defaults.invoiceFooter,
    taxEnabled: raw.taxEnabled === true,
    taxRates,
    defaultPrintFormat: format === 'a4' || format === '58mm' || format === '80mm' ? format : defaults.defaultPrintFormat,
    ...(typeof raw.logoDataUrl === 'string' && raw.logoDataUrl.startsWith('data:image/') && raw.logoDataUrl.length <= 65_536
      ? { logoDataUrl: raw.logoDataUrl } : {}),
  };
}

export function saveInvoiceSettings(
  current: InvoiceSettings,
  input: InvoiceSettingsInput,
  updatedAt = new Date().toISOString(),
): InvoiceSettings {
  if (!input.restaurantName?.trim()) throw new Error('Enter the restaurant name.');
  if (!/^[A-Z0-9-]{1,8}$/i.test(input.invoicePrefix?.trim() || '')) {
    throw new Error('Use 1–8 letters, numbers, or hyphens for the invoice prefix.');
  }
  const normalized = normalizeInvoiceSettings({ ...input, updatedAt }, updatedAt);
  if (!/^[A-Z0-9-]{1,8}$/.test(normalized.invoicePrefix)) throw new Error('Use 1–8 letters, numbers, or hyphens for the invoice prefix.');
  const totalRate = Object.values(normalized.taxRates).reduce((sum, rate) => sum + rate, 0);
  if (normalized.taxEnabled && totalRate <= 0) throw new Error('Add a tax rate before enabling tax.');
  if (totalRate > 100) throw new Error('Combined tax rates cannot exceed 100%.');
  if (normalized.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) throw new Error('Enter a valid email address or leave it blank.');
  return { ...current, ...normalized, updatedAt };
}

export function calculateInvoiceTax(subtotal: number, discount: number, settings: InvoiceSettings): InvoiceTaxLine[] {
  if (!settings.taxEnabled) return [];
  const taxableAmount = roundMoney(Math.max(0, subtotal - discount));
  return (Object.keys(taxNames) as InvoiceTaxKey[]).flatMap(key => {
    const rate = settings.taxRates[key];
    if (rate <= 0) return [];
    return [{ name: taxNames[key], rate, amount: roundMoney(taxableAmount * rate / 100) }];
  });
}

function invoiceNumberForOrder(order: DemoOrder, prefix: string): string {
  const year = new Date(order.createdAt).getUTCFullYear() || new Date().getUTCFullYear();
  const tokenDigits = order.tokenNumber.match(/\d+/)?.[0] || '1';
  const sequence = tokenDigits.slice(-4).padStart(4, '0');
  const suffix = order.id.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase().padStart(6, '0');
  return `${prefix}-${year}-${sequence}-${suffix}`;
}

function businessSnapshot(settings: InvoiceSettings): InvoiceBusinessSnapshot {
  return {
    restaurantName: settings.restaurantName,
    legalBusinessName: settings.legalBusinessName,
    address: settings.address,
    phone: settings.phone,
    email: settings.email,
    gstin: settings.gstin,
    fssaiNumber: settings.fssaiNumber,
    invoicePrefix: settings.invoicePrefix,
    invoiceFooter: settings.invoiceFooter,
    ...(settings.logoDataUrl ? { logoDataUrl: settings.logoDataUrl } : {}),
  };
}

export function createInvoiceRecord(order: DemoOrder, settings: InvoiceSettings): InvoiceRecord {
  const items = order.items.map(item => {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const lineTotal = roundMoney(item.subtotal ?? (item.unitPrice ?? 0) * quantity);
    const unitPrice = roundMoney(item.unitPrice ?? (quantity ? lineTotal / quantity : 0));
    return {
      menuItemId: item.menuItemId,
      name: item.name,
      quantity,
      unitPrice,
      lineTotal,
      ...(item.notes ? { notes: item.notes } : {}),
    };
  });
  const subtotal = roundMoney(order.subtotal ?? items.reduce((sum, item) => sum + item.lineTotal, 0));
  const status: InvoiceStatus = order.status === 'COMPLETED' ? 'FINAL' : order.status === 'CANCELLED' ? 'CANCELLED' : 'RECEIPT';
  return {
    id: `invoice-${order.id}`,
    invoiceNumber: invoiceNumberForOrder(order, settings.invoicePrefix),
    orderId: order.id,
    tokenNumber: order.tokenNumber,
    status,
    createdAt: order.createdAt,
    ...(status === 'FINAL' ? { finalizedAt: order.completedAt || order.updatedAt } : {}),
    orderCreatedAt: order.createdAt,
    ...(order.completedAt ? { orderCompletedAt: order.completedAt } : {}),
    source: order.source,
    orderType: order.orderType,
    customerName: order.customerName,
    tableInfo: order.tableInfo,
    orderNotes: order.notes,
    business: businessSnapshot(settings),
    items,
    subtotal,
    discount: roundMoney(order.discount ?? 0),
    taxLines: (order.taxLines || []).map(line => ({ ...line, amount: roundMoney(line.amount) })),
    ...(order.deliveryCharge ? { deliveryCharge: roundMoney(order.deliveryCharge) } : {}),
    otherCharges: (order.otherCharges || []).map(charge => ({ ...charge, amount: roundMoney(charge.amount) })),
    total: roundMoney(order.total),
    paymentStatus: 'Not Recorded',
  };
}

export function syncInvoiceForOrder(
  invoices: InvoiceRecord[],
  order: DemoOrder,
  settings: InvoiceSettings,
): InvoiceRecord[] {
  const existing = invoices.find(invoice => invoice.orderId === order.id);
  const status: InvoiceStatus = order.status === 'COMPLETED' ? 'FINAL' : order.status === 'CANCELLED' ? 'CANCELLED' : 'RECEIPT';
  if (!existing) return [...invoices, createInvoiceRecord(order, settings)];
  if (existing.status === status) return invoices;
  return invoices.map(invoice => {
    if (invoice.orderId !== order.id) return invoice;
    const { finalizedAt: _finalizedAt, ...snapshot } = invoice;
    return {
      ...snapshot,
      status,
      ...(status === 'FINAL' ? { finalizedAt: order.completedAt || order.updatedAt } : {}),
      ...(order.completedAt ? { orderCompletedAt: order.completedAt } : {}),
    };
  });
}

export function ensureOrderInvoices(
  orders: DemoOrder[],
  invoices: InvoiceRecord[] | undefined,
  settings: InvoiceSettings,
): InvoiceRecord[] {
  return orders.reduce((current, order) => syncInvoiceForOrder(current, order, settings), invoices || []);
}

export function mergeInvoiceRecords(left: InvoiceRecord[] = [], right: InvoiceRecord[] = []): InvoiceRecord[] {
  const result = new Map(left.map(invoice => [invoice.orderId, invoice]));
  right.forEach(invoice => {
    const existing = result.get(invoice.orderId);
    if (!existing) { result.set(invoice.orderId, invoice); return; }
    const priority: Record<InvoiceStatus, number> = { RECEIPT: 0, CANCELLED: 1, FINAL: 1 };
    const replace = priority[invoice.status] > priority[existing.status]
      || (priority[invoice.status] === priority[existing.status] && (invoice.finalizedAt || invoice.createdAt) > (existing.finalizedAt || existing.createdAt));
    if (replace) result.set(invoice.orderId, invoice);
  });
  return [...result.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function invoiceSourceLabel(source: string): string {
  return source === 'website' || source === 'demo_web' ? 'Website'
    : source === 'whatsapp' || source === 'whatsapp_demo' ? 'WhatsApp'
      : source === 'delivery' ? 'Delivery'
        : source === 'counter' ? 'Counter' : 'Other';
}
