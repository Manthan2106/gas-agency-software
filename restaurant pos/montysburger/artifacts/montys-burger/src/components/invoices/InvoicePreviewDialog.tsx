import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import type { InvoicePrintFormat, InvoiceRecord } from '../../invoices';
import { invoiceMoney, invoiceSourceLabel } from '../../invoices';
import { downloadInvoicePdf } from '../../invoice-pdf';
import './invoice.css';

type Props = {
  invoice: InvoiceRecord;
  defaultFormat?: InvoicePrintFormat;
  autoPrint?: boolean;
  onClose: () => void;
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function InvoiceLine({ item }: { item: InvoiceRecord['items'][number] }) {
  return <div className="invoice-item-row">
    <div className="invoice-item-description">
      <strong>{item.name}</strong>
      <small>{item.quantity} × {invoiceMoney(item.unitPrice)} each</small>
      {item.notes && <small className="invoice-item-note">Note: {item.notes}</small>}
    </div>
    <strong className="invoice-item-amount">{invoiceMoney(item.lineTotal)}</strong>
  </div>;
}

export function InvoicePreviewDialog({ invoice, defaultFormat = '80mm', autoPrint = false, onClose }: Props) {
  const [format, setFormat] = useState<InvoicePrintFormat>(defaultFormat);
  const printedOnOpen = useRef(false);
  const cleanupPrint = useCallback(() => {
    document.body.classList.remove('invoice-printing');
    delete document.body.dataset.invoiceFormat;
  }, []);
  const printInvoice = useCallback(() => {
    document.body.classList.add('invoice-printing');
    document.body.dataset.invoiceFormat = format;
    const afterPrint = () => {
      cleanupPrint();
      window.removeEventListener('afterprint', afterPrint);
    };
    window.addEventListener('afterprint', afterPrint);
    window.setTimeout(() => window.print(), 80);
    window.setTimeout(afterPrint, 10_000);
  }, [cleanupPrint, format]);

  useEffect(() => {
    if (!autoPrint || printedOnOpen.current) return;
    printedOnOpen.current = true;
    const timer = window.setTimeout(printInvoice, 150);
    return () => window.clearTimeout(timer);
  }, [autoPrint, printInvoice]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.body.classList.contains('invoice-printing')) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cleanupPrint();
    };
  }, [cleanupPrint, onClose]);

  const title = invoice.status === 'FINAL' ? 'FINAL BILL' : invoice.status === 'CANCELLED' ? 'CANCELLED RECEIPT' : 'ORDER RECEIPT';
  const orderType = invoice.orderType === 'dine_in' ? 'Dine-in' : invoice.orderType === 'pickup' ? 'Pickup' : '';
  return <div className="invoice-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="invoice-dialog-shell" role="dialog" aria-modal="true" aria-labelledby="invoice-dialog-title">
      <header className="invoice-toolbar">
        <div><span>INVOICE PREVIEW</span><h2 id="invoice-dialog-title">{invoice.invoiceNumber}</h2></div>
        <button type="button" className="invoice-icon-button" aria-label="Close invoice preview" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="invoice-toolbar-actions">
        <label className="invoice-format-control">Print format
          <select aria-label="Invoice print format" value={format} onChange={event => setFormat(event.target.value as InvoicePrintFormat)}>
            <option value="a4">A4 paper</option><option value="80mm">80 mm receipt</option><option value="58mm">58 mm receipt</option>
          </select>
        </label>
        <button type="button" className="invoice-action-button" onClick={() => downloadInvoicePdf(invoice, format)}><Download size={15} /> Download PDF</button>
        <button type="button" className="invoice-action-button invoice-action-primary" onClick={printInvoice}><Printer size={15} /> Print</button>
      </div>
      <div className="invoice-print-root">
        <article className={`invoice-paper invoice-paper-${format}`} aria-label={`${title}, ${invoice.invoiceNumber}`}>
          {invoice.status === 'CANCELLED' && <div className="invoice-cancel-watermark" aria-hidden="true">CANCELLED</div>}
          {invoice.business.logoDataUrl && <img className="invoice-logo" src={invoice.business.logoDataUrl} alt="" />}
          <header className="invoice-business-header">
            <h1>{invoice.business.restaurantName}</h1>
            {invoice.business.legalBusinessName && <p>{invoice.business.legalBusinessName}</p>}
            {invoice.business.address && <p>{invoice.business.address}</p>}
            {(invoice.business.phone || invoice.business.email) && <p>{[invoice.business.phone, invoice.business.email].filter(Boolean).join(' · ')}</p>}
            {invoice.business.gstin && <p>GSTIN: {invoice.business.gstin}</p>}
            {invoice.business.fssaiNumber && <p>FSSAI: {invoice.business.fssaiNumber}</p>}
          </header>
          <div className="invoice-document-title"><strong>{title}</strong><span>{invoice.status === 'FINAL' ? 'Finalized' : invoice.status === 'CANCELLED' ? 'Cancelled order' : 'Not a payment confirmation'}</span></div>
          <div className="invoice-meta-grid">
            <div><span>Invoice number</span><strong>{invoice.invoiceNumber}</strong></div>
            <div><span>Order token</span><strong>{invoice.tokenNumber}</strong></div>
            <div><span>Order date</span><strong>{formatDate(invoice.orderCreatedAt)}</strong></div>
            {invoice.finalizedAt && <div><span>Completed</span><strong>{formatDate(invoice.finalizedAt)}</strong></div>}
            {invoice.customerName && <div><span>Customer</span><strong>{invoice.customerName}</strong></div>}
            {(orderType || invoice.tableInfo) && <div><span>Order type</span><strong>{[orderType, invoice.tableInfo].filter(Boolean).join(' · ')}</strong></div>}
            <div><span>Source</span><strong>{invoiceSourceLabel(invoice.source)}</strong></div>
            <div><span>Payment status</span><strong>{invoice.paymentStatus}</strong></div>
          </div>
          <div className="invoice-items">
            <div className="invoice-items-heading"><span>Item</span><span>Amount</span></div>
            {invoice.items.map((item, index) => <InvoiceLine item={item} key={`${item.menuItemId || item.name}-${index}`} />)}
          </div>
          <div className="invoice-totals">
            <div><span>Subtotal</span><strong>{invoiceMoney(invoice.subtotal)}</strong></div>
            {invoice.discount > 0 && <div><span>Discount</span><strong>−{invoiceMoney(invoice.discount)}</strong></div>}
            {invoice.taxLines.map(line => <div key={line.name}><span>{line.name} ({line.rate}%)</span><strong>{invoiceMoney(line.amount)}</strong></div>)}
            {(invoice.deliveryCharge || 0) > 0 && <div><span>Delivery</span><strong>{invoiceMoney(invoice.deliveryCharge || 0)}</strong></div>}
            {invoice.otherCharges.map((charge, index) => <div key={`${charge.label}-${index}`}><span>{charge.label}</span><strong>{invoiceMoney(charge.amount)}</strong></div>)}
            <div className="invoice-grand-total"><span>Total</span><strong>{invoiceMoney(invoice.total)}</strong></div>
          </div>
          <footer className="invoice-document-footer">
            <p>Payment status: {invoice.paymentStatus}. This document does not confirm payment.</p>
            {invoice.status === 'CANCELLED' && <strong className="invoice-cancel-note">Cancelled order — not a sales bill.</strong>}
            {invoice.business.invoiceFooter && <p>{invoice.business.invoiceFooter}</p>}
          </footer>
        </article>
      </div>
    </section>
  </div>;
}
