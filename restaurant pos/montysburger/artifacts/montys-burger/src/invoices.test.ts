import { describe, expect, it } from 'vitest';
import { menuItems } from './data';
import {
  applyOrderStatus, appendWebsiteOrder, createSeedState, createWebsiteOrderRecord, decideCancellation,
} from './operations';
import {
  calculateInvoiceTax, saveInvoiceSettings,
} from './invoices';
import { createInvoicePdf } from './invoice-pdf';

const timestamp = '2026-09-25T10:00:00.000Z';
const item = menuItems[0];

describe('order receipts and final bills', () => {
  it('creates one invoice snapshot per seeded order without changing sales', () => {
    const state = createSeedState(Date.parse(timestamp));
    expect(state.invoices).toHaveLength(state.orders.length);
    expect(state.invoices.every(invoice => invoice.total === state.orders.find(order => order.id === invoice.orderId)?.total)).toBe(true);
    expect(state.invoices.filter(invoice => invoice.status === 'FINAL')).toHaveLength(
      state.orders.filter(order => order.status === 'COMPLETED').length,
    );
    expect(state.invoices.find(invoice => invoice.tokenNumber === 'M047')).toMatchObject({
      status: 'FINAL',
      paymentStatus: 'Not Recorded',
      total: state.orders.find(order => order.tokenNumber === 'M047')?.total,
    });
  });

  it('keeps the same invoice number and snapshot through completion and adds only the existing completion sale', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: item.id, quantity: 2 }],
      orderType: 'pickup',
    }, timestamp);
    let current = appendWebsiteOrder(base, order, timestamp);
    const receipt = current.invoices.find(invoice => invoice.orderId === order.id)!;
    const initialSales = current.finance.sales.length;
    expect(receipt.status).toBe('RECEIPT');
    expect(receipt.total).toBe(order.total);
    expect(current.finance.sales).toHaveLength(initialSales);

    current = applyOrderStatus(current, order.id, 'ACCEPTED', undefined, timestamp);
    current = applyOrderStatus(current, order.id, 'PREPARING', undefined, timestamp);
    current = applyOrderStatus(current, order.id, 'READY', undefined, timestamp);
    current = applyOrderStatus(current, order.id, 'COMPLETED', undefined, timestamp);
    const finalInvoice = current.invoices.find(invoice => invoice.orderId === order.id)!;
    expect(finalInvoice.status).toBe('FINAL');
    expect(finalInvoice.invoiceNumber).toBe(receipt.invoiceNumber);
    expect(finalInvoice.items).toEqual(receipt.items);
    expect(finalInvoice.total).toBe(order.total);
    expect(current.finance.sales).toHaveLength(initialSales + 1);
  });

  it('does not replace saved line prices with later order or menu edits', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: item.id, quantity: 1 }],
      orderType: 'pickup',
    }, timestamp);
    const placed = appendWebsiteOrder(base, order, timestamp);
    const invoice = placed.invoices.find(entry => entry.orderId === order.id)!;
    const changedOrder = {
      ...order,
      subtotal: 99_999,
      total: 99_999,
      items: order.items.map(line => ({ ...line, unitPrice: 99_999, subtotal: 99_999 })),
    };
    const laterState = {
      ...placed,
      orders: placed.orders.map(existing => existing.id === order.id ? changedOrder : existing),
    };
    const accepted = applyOrderStatus(laterState, order.id, 'ACCEPTED', undefined, timestamp);
    const unchangedInvoice = accepted.invoices.find(entry => entry.orderId === order.id)!;
    expect(unchangedInvoice.items).toEqual(invoice.items);
    expect(unchangedInvoice.subtotal).toBe(order.subtotal);
    expect(unchangedInvoice.total).toBe(order.total);
  });

  it('marks cancelled orders clearly and does not add a completed-order sale', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: item.id, quantity: 1 }],
      orderType: 'pickup',
    }, timestamp);
    const placed = appendWebsiteOrder(base, order, timestamp);
    const cancelled = applyOrderStatus(placed, order.id, 'CANCELLED', 'Cancelled by Manager', timestamp);
    const invoice = cancelled.invoices.find(entry => entry.orderId === order.id)!;
    expect(invoice.status).toBe('CANCELLED');
    expect(invoice.total).toBe(order.total);
    expect(cancelled.finance.sales).toHaveLength(placed.finance.sales.length);
  });

  it('captures configured tax after discount and stores the same total on the order and invoice', () => {
    const base = createSeedState(Date.parse(timestamp));
    const invoiceSettings = saveInvoiceSettings(base.invoiceSettings, {
      ...base.invoiceSettings,
      taxEnabled: true,
      taxRates: { cgst: 2.5, sgst: 2.5, igst: 0, other: 0 },
    }, timestamp);
    const tax = calculateInvoiceTax(1_000, 100, invoiceSettings);
    expect(tax).toEqual([
      { name: 'CGST', rate: 2.5, amount: 22.5 },
      { name: 'SGST', rate: 2.5, amount: 22.5 },
    ]);

    const orderBase = { ...base, invoiceSettings };
    const discount = Math.min(10, item.price);
    const order = createWebsiteOrderRecord(orderBase, {
      items: [{ menuItemId: item.id, quantity: 1 }],
      orderType: 'pickup',
      discount,
      couponCode: 'DEMO10',
    }, timestamp);
    const saved = appendWebsiteOrder(orderBase, order, timestamp);
    const invoice = saved.invoices.find(entry => entry.orderId === order.id)!;
    expect(order.total).toBe(order.subtotal! - discount + invoice.taxLines.reduce((sum, line) => sum + line.amount, 0));
    expect(invoice.taxLines).toEqual(order.taxLines);
    expect(invoice.total).toBe(order.total);
  });

  it('keeps cancelled and completed totals separate from payment status', () => {
    const base = createSeedState(Date.parse(timestamp));
    const order = createWebsiteOrderRecord(base, {
      items: [{ menuItemId: item.id, quantity: 1 }],
      orderType: 'pickup',
    }, timestamp);
    const placed = appendWebsiteOrder(base, order, timestamp);
    const requested = applyOrderStatus(placed, order.id, 'CANCEL_REQUESTED', 'Item unavailable', timestamp);
    const resolved = decideCancellation(requested, order.id, true, timestamp);
    const invoice = resolved.invoices.find(entry => entry.orderId === order.id)!;
    expect(invoice.status).toBe('CANCELLED');
    expect(invoice.paymentStatus).toBe('Not Recorded');
  });

  it('produces genuine PDF documents for A4 and both receipt widths', async () => {
    const invoice = createSeedState(Date.parse(timestamp)).invoices.find(entry => entry.status === 'FINAL')!;
    for (const format of ['a4', '80mm', '58mm'] as const) {
      const pdf = await createInvoicePdf(invoice, format);
      const bytes = new Uint8Array(pdf.output('arraybuffer'));
      expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
      expect(bytes.length).toBeGreaterThan(1_000);
    }
  });
});
