import { useMemo, useState } from 'react';
import { Download, Eye, Printer, Search } from 'lucide-react';
import type { DemoOrder } from '../../operations';
import type { InvoiceRecord } from '../../invoices';
import { invoiceMoney, invoiceSourceLabel } from '../../invoices';

type Props = {
  invoices: InvoiceRecord[];
  orders: DemoOrder[];
  completedOnly?: boolean;
  startDate?: string;
  endDate?: string;
  onView: (invoice: InvoiceRecord) => void;
  onPrint: (invoice: InvoiceRecord) => void;
  onDownload: (invoice: InvoiceRecord) => void;
};

function statusLabel(status: InvoiceRecord['status']): string {
  return status === 'FINAL' ? 'Final bill' : status === 'CANCELLED' ? 'Cancelled' : 'Order receipt';
}

export function InvoiceHistoryTable({
  invoices, orders, completedOnly = false, startDate, endDate, onView, onPrint, onDownload,
}: Props) {
  const [query, setQuery] = useState('');
  const orderById = useMemo(() => new Map(orders.map(order => [order.id, order])), [orders]);
  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...invoices]
      .filter(invoice => !completedOnly || invoice.status === 'FINAL')
      .filter(invoice => {
        const date = invoice.createdAt.slice(0, 10);
        return (!startDate || date >= startDate) && (!endDate || date <= endDate);
      })
      .filter(invoice => {
        if (!normalized) return true;
        const order = orderById.get(invoice.orderId);
        return [invoice.invoiceNumber, invoice.orderId, invoice.tokenNumber, order?.customerName]
          .some(value => value?.toLowerCase().includes(normalized));
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [invoices, completedOnly, startDate, endDate, query, orderById]);

  return <div className="invoice-history">
    <div className="invoice-history-toolbar">
      <div><strong>{visible.length} {completedOnly ? 'completed bill' : 'invoice'}{visible.length === 1 ? '' : 's'}</strong><span>Search by invoice number, order ID, token, or customer.</span></div>
      <label className="invoice-history-search"><Search size={15} /><span className="invoice-visually-hidden">Search invoices</span><input type="search" placeholder="Search invoices" value={query} onChange={event => setQuery(event.target.value)} /></label>
    </div>
    {visible.length ? <div className="invoice-history-table-wrap"><table className="invoice-history-table">
      <thead><tr><th>Invoice</th><th>Order</th><th>Date</th><th>Source</th><th>Type</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{visible.map(invoice => {
        const orderType = invoice.orderType === 'dine_in' ? 'Dine-in' : invoice.orderType === 'pickup' ? 'Pickup' : '—';
        return <tr key={invoice.id}>
          <td><strong>{invoice.invoiceNumber}</strong><small>{invoice.customerName || 'Guest'}</small></td>
          <td><strong>{invoice.tokenNumber}</strong><small>{invoice.orderId}</small></td>
          <td>{new Date(invoice.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
          <td>{invoiceSourceLabel(invoice.source)}</td><td>{orderType}</td><td><strong>{invoiceMoney(invoice.total)}</strong></td>
          <td><span className={`invoice-history-status is-${invoice.status.toLowerCase()}`}>{statusLabel(invoice.status)}</span></td>
          <td><div className="invoice-history-actions">
            <button type="button" onClick={() => onView(invoice)} aria-label={`View ${invoice.invoiceNumber}`} title="View"><Eye size={14} /></button>
            <button type="button" onClick={() => onPrint(invoice)} aria-label={`Print ${invoice.invoiceNumber}`} title="Print"><Printer size={14} /></button>
            <button type="button" onClick={() => onDownload(invoice)} aria-label={`Download ${invoice.invoiceNumber} PDF`} title="Download PDF"><Download size={14} /></button>
          </div></td>
        </tr>;
      })}</tbody>
    </table></div> : <div className="invoice-history-empty">
      <strong>{completedOnly ? 'No completed bills in this period' : 'No invoices match this search'}</strong>
      <span>{completedOnly ? 'Completed orders appear here with a final bill.' : 'Receipts are created when orders are placed; completed orders are marked as final bills.'}</span>
    </div>}
    <p className="invoice-history-note">Invoices use saved order snapshots. Payment is not recorded, and cancelled orders are not sales bills.</p>
  </div>;
}
