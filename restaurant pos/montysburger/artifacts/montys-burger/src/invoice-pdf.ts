import type { jsPDF } from 'jspdf';
import type { InvoicePrintFormat, InvoiceRecord } from './invoices';

function inr(amount: number): string {
  return `INR ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
}

function addWrapped(doc: jsPDF, text: string, x: number, y: number, width: number, lineHeight: number): number {
  const lines = doc.splitTextToSize(text, width) as string[];
  doc.text(lines, x, y);
  return y + Math.max(1, lines.length) * lineHeight;
}

function addRule(doc: jsPDF, x: number, y: number, width: number) {
  doc.setDrawColor(185, 177, 165);
  doc.setLineWidth(0.25);
  doc.line(x, y, x + width, y);
}

export async function createInvoicePdf(invoice: InvoiceRecord, format: InvoicePrintFormat): Promise<jsPDF> {
  const { jsPDF: JsPDF } = await import('jspdf');
  const width = format === 'a4' ? 210 : format === '80mm' ? 80 : 58;
  const margin = format === 'a4' ? 14 : 4;
  const contentWidth = width - margin * 2;
  const lineHeight = format === 'a4' ? 5 : 4;
  const fontSize = format === 'a4' ? 9 : 7.5;
  const estimatedRows = invoice.items.reduce((sum, item) => sum + Math.max(1, Math.ceil(item.name.length / (format === '58mm' ? 18 : format === '80mm' ? 30 : 42))) * 10, 0);
  const thermalHeight = Math.max(150, 128 + estimatedRows + invoice.taxLines.length * 6 + invoice.otherCharges.length * 6);
  const doc = new JsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: format === 'a4' ? 'a4' : [width, thermalHeight],
    compress: true,
  });
  const center = width / 2;
  const amountX = width - margin;
  let y = margin + 3;
  if (invoice.business.logoDataUrl) {
    try {
      const imageFormat = invoice.business.logoDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const logoWidth = format === 'a4' ? 24 : 17;
      const logoHeight = logoWidth * 0.5;
      doc.addImage(invoice.business.logoDataUrl, imageFormat, center - logoWidth / 2, y - 1, logoWidth, logoHeight);
      y += logoHeight + 1;
    } catch { /* a malformed optional logo does not block a bill download */ }
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(format === 'a4' ? 16 : 11);
  y = addWrapped(doc, invoice.business.restaurantName, margin, y, contentWidth, lineHeight + 1);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  if (invoice.business.legalBusinessName) y = addWrapped(doc, invoice.business.legalBusinessName, margin, y, contentWidth, lineHeight);
  if (invoice.business.address) y = addWrapped(doc, invoice.business.address, margin, y, contentWidth, lineHeight);
  const contact = [invoice.business.phone, invoice.business.email].filter(Boolean).join(' · ');
  if (contact) y = addWrapped(doc, contact, margin, y, contentWidth, lineHeight);
  if (invoice.business.gstin) y = addWrapped(doc, `GSTIN: ${invoice.business.gstin}`, margin, y, contentWidth, lineHeight);
  if (invoice.business.fssaiNumber) y = addWrapped(doc, `FSSAI: ${invoice.business.fssaiNumber}`, margin, y, contentWidth, lineHeight);
  y += 1;
  addRule(doc, margin, y, contentWidth);
  y += lineHeight + 1;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(format === 'a4' ? 13 : 9);
  const title = invoice.status === 'FINAL' ? 'FINAL BILL' : invoice.status === 'CANCELLED' ? 'CANCELLED RECEIPT' : 'ORDER RECEIPT';
  doc.text(title, center, y, { align: 'center' });
  y += lineHeight + 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  y = addWrapped(doc, `Invoice: ${invoice.invoiceNumber}`, margin, y, contentWidth, lineHeight);
  y = addWrapped(doc, `Order: ${invoice.tokenNumber}  ·  ${invoice.orderId}`, margin, y, contentWidth, lineHeight);
  y = addWrapped(doc, `Date: ${new Date(invoice.createdAt).toLocaleString('en-IN')}`, margin, y, contentWidth, lineHeight);
  if (invoice.finalizedAt) y = addWrapped(doc, `Completed: ${new Date(invoice.finalizedAt).toLocaleString('en-IN')}`, margin, y, contentWidth, lineHeight);
  if (invoice.customerName) y = addWrapped(doc, `Customer: ${invoice.customerName}`, margin, y, contentWidth, lineHeight);
  const orderType = invoice.orderType === 'dine_in' ? 'Dine-in' : invoice.orderType === 'pickup' ? 'Pickup' : '';
  if (orderType || invoice.tableInfo) y = addWrapped(doc, `Order type: ${[orderType, invoice.tableInfo].filter(Boolean).join(' · ')}`, margin, y, contentWidth, lineHeight);
  y = addWrapped(doc, `Payment status: ${invoice.paymentStatus}`, margin, y, contentWidth, lineHeight);
  y += 1;
  addRule(doc, margin, y, contentWidth);
  y += lineHeight + 1;

  const qtyWidth = format === 'a4' ? 12 : 0;
  const rateWidth = format === 'a4' ? 27 : 0;
  const itemWidth = contentWidth - qtyWidth - rateWidth - (format === 'a4' ? 34 : 22);
  doc.setFont('helvetica', 'bold');
  doc.text('Item', margin, y);
  if (format === 'a4') {
    doc.text('Qty', margin + itemWidth + 2, y);
    doc.text('Rate', margin + itemWidth + qtyWidth + 4, y);
  }
  doc.text('Amount', amountX, y, { align: 'right' });
  y += lineHeight + 1;
  doc.setFont('helvetica', 'normal');
  for (const item of invoice.items) {
    const nameLines = doc.splitTextToSize(`${format === 'a4' ? '' : `${item.quantity} × `}${item.name}`, itemWidth) as string[];
    doc.text(nameLines, margin, y);
    if (format === 'a4') {
      doc.text(String(item.quantity), margin + itemWidth + 2, y);
      doc.text(inr(item.unitPrice), margin + itemWidth + qtyWidth + 4, y);
    }
    doc.text(inr(item.lineTotal), amountX, y, { align: 'right' });
    y += Math.max(lineHeight, nameLines.length * lineHeight);
    if (format !== 'a4') {
      y = addWrapped(doc, `${inr(item.unitPrice)} each`, margin + 3, y, contentWidth - 6, lineHeight);
    }
    y += 1;
  }
  y += 1;
  addRule(doc, margin, y, contentWidth);
  y += lineHeight + 1;
  const addTotal = (label: string, value: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(label, margin, y);
    doc.text(value, amountX, y, { align: 'right' });
    y += lineHeight + 1;
  };
  addTotal('Subtotal', inr(invoice.subtotal));
  if (invoice.discount > 0) addTotal('Discount', `−${inr(invoice.discount)}`);
  invoice.taxLines.forEach(line => addTotal(`${line.name} (${line.rate}%)`, inr(line.amount)));
  if ((invoice.deliveryCharge || 0) > 0) addTotal('Delivery', inr(invoice.deliveryCharge || 0));
  invoice.otherCharges.forEach(charge => addTotal(charge.label, inr(charge.amount)));
  y += 1;
  addRule(doc, margin, y, contentWidth);
  y += lineHeight + 1;
  addTotal('TOTAL', inr(invoice.total), true);
  if (invoice.status === 'CANCELLED') {
    y += 2;
    doc.setTextColor(170, 35, 35);
    doc.setFont('helvetica', 'bold');
    y = addWrapped(doc, 'CANCELLED — NOT A SALES BILL', margin, y, contentWidth, lineHeight);
    doc.setTextColor(30, 30, 30);
  }
  if (invoice.business.invoiceFooter) {
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    addWrapped(doc, invoice.business.invoiceFooter, margin, y, contentWidth, lineHeight);
  }
  return doc;
}

export async function downloadInvoicePdf(invoice: InvoiceRecord, format: InvoicePrintFormat): Promise<void> {
  try {
    const doc = await createInvoicePdf(invoice, format);
    const safeNumber = invoice.invoiceNumber.replace(/[^A-Z0-9-]/gi, '-');
    doc.save(`invoice-${safeNumber}-${format}.pdf`);
  } catch {
    if (typeof window !== 'undefined') window.alert('The invoice PDF could not be created. Please try printing this invoice instead.');
  }
}
