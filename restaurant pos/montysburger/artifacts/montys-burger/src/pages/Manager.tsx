import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, BadgeCheck, BellRing, Boxes, ChefHat, Clock3, ListChecks,
  MessageCircle, Package, Plus, RotateCcw, SlidersHorizontal, Tag, X,
} from 'lucide-react';
import { useAnalytics } from '../analytics';
import { categories, menuItems, price } from '../data';
import {
  operationalMetrics, useOperations, type DemoOrder, type OperationsEvent,
} from '../operations';
import { invoiceMoney } from '../invoices';
import {
  OperationsHeader, OrderAge, OrderLines, OrderStatusPill, sourceName, timeLabel,
} from '../operations-ui';
import { ManagerInventoryControls } from '../components/InventoryOperations';
import { InvoicePreviewDialog } from '../components/invoices/InvoicePreviewDialog';
import { downloadInvoicePdf } from '../invoice-pdf';
import type { InvoiceRecord } from '../invoices';
import { LiveManagerPage } from './StaffOrders';
import '../operations.css';

type Section = 'operations' | 'orders' | 'kitchen' | 'inventory' | 'availability' | 'offers' | 'whatsapp' | 'activity';
const navigation = [
  { id: 'operations', label: 'Operations', icon: Activity },
  { id: 'orders', label: 'Orders', icon: ListChecks },
  { id: 'kitchen', label: 'Kitchen', icon: ChefHat },
  { id: 'inventory', label: 'Stock & Purchasing', icon: Boxes },
  { id: 'availability', label: 'Menu Availability', icon: Package },
  { id: 'offers', label: 'Offers', icon: Tag },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'activity', label: 'Activity', icon: Clock3 },
] as const;

function ManagerOrderCard({
  order, now, target, onDetails, onNext, onCancel, onPriority,
}: {
  order: DemoOrder; now: number; target: number;
  onDetails: () => void; onNext: () => void; onCancel: () => void; onPriority: () => void;
}) {
  const action = {
    PLACED: 'Accept order',
    NEW: 'Accept order',
    ACCEPTED: 'Move to Preparing',
    PREPARING: 'Mark Ready',
    READY: 'Mark Completed',
    COMPLETED: '',
    CANCEL_REQUESTED: '',
    CANCELLED: '',
  }[order.status];
  return <article className={`ops-order-card ${order.priority === 'high' ? 'is-priority' : ''}`}>
    <div className="ops-order-card-top"><strong className="ops-token">{order.tokenNumber}</strong><OrderAge order={order} now={now} target={target} /></div>
    <div className="ops-card-meta"><OrderStatusPill status={order.status} /><span className="ops-source">{sourceName(order.source)}</span>{order.priority === 'high' && <span className="ops-high-priority">High priority</span>}</div>
    <OrderLines order={order} />
    <div className="ops-order-total"><span>{order.source === 'website' ? 'Demo order total' : 'Illustrative subtotal'}</span><strong>{invoiceMoney(order.total)}</strong></div>
    <div className="ops-order-actions">
      {action && <button className="ops-btn ops-btn-primary" onClick={onNext}>{action} <ArrowRight size={13} /></button>}
      <button className="ops-btn" onClick={onDetails}>Details</button>
      <button className="ops-btn" onClick={onPriority}>{order.priority === 'high' ? 'Normal priority' : 'Prioritize'}</button>
      {order.status !== 'CANCEL_REQUESTED' && <button className="ops-btn ops-btn-danger" onClick={onCancel}>Cancel</button>}
    </div>
  </article>;
}

function EventFeed({ activity, limit }: { activity: OperationsEvent[]; limit?: number }) {
  const rows = typeof limit === 'number' ? activity.slice(0, limit) : activity;
  return rows.length ? <div className="ops-panel-body ops-feed">{rows.map(entry => <div className="ops-feed-row" key={entry.id}>
    <time className="ops-feed-time" dateTime={entry.timestamp}>{timeLabel(entry.timestamp)}</time>
    <div><strong>{entry.message}</strong><small>{entry.details || entry.type.replaceAll('_', ' ')}</small></div>
  </div>)}</div> : <div className="ops-empty">No operational changes yet.</div>;
}

function leadItems(properties: Record<string, unknown>): string {
  if (Array.isArray(properties.lineItems)) {
    const names = properties.lineItems.flatMap(line => {
      if (!line || typeof line !== 'object') return [];
      const { productId, quantity } = line as Record<string, unknown>;
      const item = menuItems.find(entry => entry.id === productId);
      return item ? [`${typeof quantity === 'number' ? quantity : 1} × ${item.name}`] : [];
    });
    if (names.length) return names.join(', ');
  }
  return Array.isArray(properties.productIds) ? properties.productIds.map(id => menuItems.find(item => item.id === id)?.name || '').filter(Boolean).join(', ') || 'General inquiry' : 'General inquiry';
}

function OrderDetails({
  order, invoice, onClose, onNext, onPriority, onCancel, onViewBill, onPrintBill, onDownloadBill,
}: {
  order: DemoOrder; invoice?: InvoiceRecord; onClose: () => void; onNext: () => void; onPriority: () => void; onCancel: () => void;
  onViewBill: () => void; onPrintBill: () => void; onDownloadBill: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = [...(panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]') || [])];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', keyDown);
    return () => { window.removeEventListener('keydown', keyDown); if (previous?.isConnected) previous.focus(); };
  }, [onClose]);
  const next = {
    PLACED: 'Accept order', NEW: 'Accept order', ACCEPTED: 'Move to Preparing', PREPARING: 'Mark Ready', READY: 'Mark Completed',
    COMPLETED: '', CANCEL_REQUESTED: '', CANCELLED: '',
  }[order.status];
  return <div className="ops-detail-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className="ops-detail" ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="manager-order-detail-title">
      <div className="ops-detail-head"><div><span className="ops-detail-eyebrow">ILLUSTRATIVE ORDER</span><h2 id="manager-order-detail-title">{order.tokenNumber}</h2><OrderStatusPill status={order.status} /></div><button className="ops-close" ref={closeRef} aria-label="Close order details" onClick={onClose}><X size={19} /></button></div>
      <div className="ops-detail-block"><h3>Order information</h3><p>Source: {sourceName(order.source)}</p>{order.customerName && <p>Customer display name: {order.customerName}</p>}{order.orderType && <p>Order type: {order.orderType === 'dine_in' ? 'Dine-in' : 'Pickup'}{order.tableInfo ? ` · ${order.tableInfo}` : ''}</p>}<p>Created: {new Date(order.createdAt).toLocaleString('en-IN')}</p><p>Priority: {order.priority}</p><p>Demo order total: <strong>{invoiceMoney(order.total)}</strong> · no payment recorded</p>{order.discount !== undefined && order.discount > 0 && <p>Coupon {order.couponCode}: −{invoiceMoney(order.discount)}</p>}</div>
      <div className="ops-detail-block"><h3>Items to prepare</h3><OrderLines order={order} large /></div>
      {order.notes && <div className="ops-detail-block"><h3>Customer order note</h3><p>{order.notes}</p></div>}
      <div className="ops-detail-block"><h3>Progress</h3>
        <p>Preparation started: {order.preparationStartedAt ? timeLabel(order.preparationStartedAt) : 'Not started'}</p>
        <p>Ready: {order.readyAt ? timeLabel(order.readyAt) : 'Not yet'}</p>
        <p>Completed: {order.completedAt ? timeLabel(order.completedAt) : 'Not yet'}</p>
        {order.cancellationReason && <p>Cancellation reason: {order.cancellationReason}</p>}
      </div>
      {invoice && <div className="ops-detail-block"><h3>Customer document</h3><p>{invoice.status === 'FINAL' ? 'Final bill' : invoice.status === 'CANCELLED' ? 'Cancelled receipt; not a sales bill' : 'Order receipt; not a payment confirmation'} · {invoice.invoiceNumber}</p>
        <div className="invoice-manager-actions"><button className="ops-btn" onClick={onViewBill}>View</button><button className="ops-btn" onClick={onPrintBill}>Print</button><button className="ops-btn" onClick={onDownloadBill}>Download PDF</button></div>
      </div>}
      <div className="ops-detail-actions">
        {next && <button className="ops-btn ops-btn-primary" onClick={onNext}>{next}</button>}
        {!['COMPLETED', 'CANCELLED'].includes(order.status) && <button className="ops-btn" onClick={onPriority}>{order.priority === 'high' ? 'Return to normal priority' : 'Set high priority'}</button>}
        {!['COMPLETED', 'CANCELLED', 'CANCEL_REQUESTED'].includes(order.status) && <button className="ops-btn ops-btn-danger" onClick={onCancel}>Cancel demo order</button>}
      </div>
    </aside>
  </div>;
}

export default function Manager({ live = false }: { live?: boolean }) {
  return live ? <LiveManagerPage /> : <DemoManagerPage />;
}

function DemoManagerPage() {
  const ops = useOperations();
  const { events } = useAnalytics();
  const { state, setOrderStatus, resolveCancellation, setPriority, setItemAvailable, setOfferActive, setPrepTargetMinutes, generateOrder, resetDemo } = ops;
  const [section, setSection] = useState<Section>('operations');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [autoPrintInvoiceId, setAutoPrintInvoiceId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState('all');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);
  const metrics = operationalMetrics(state, now);
  const selected = state.orders.find(order => order.id === selectedId);
  const selectedInvoice = state.invoices.find(invoice => invoice.id === invoiceId);
  const active = state.orders.filter(order => !['COMPLETED', 'CANCELLED'].includes(order.status));
  const cancellations = state.orders.filter(order => order.status === 'CANCEL_REQUESTED');
  const nextStatus = (order: DemoOrder) => {
    const next = { PLACED: 'ACCEPTED', NEW: 'ACCEPTED', ACCEPTED: 'PREPARING', PREPARING: 'READY', READY: 'COMPLETED' } as const;
    if (order.status in next) setOrderStatus(order.id, next[order.status as keyof typeof next]);
  };
  const showInvoice = (order: DemoOrder, print = false) => {
    const invoice = state.invoices.find(item => item.orderId === order.id);
    if (!invoice) return;
    setInvoiceId(invoice.id);
    setAutoPrintInvoiceId(print ? invoice.id : null);
  };
  const downloadBill = (order: DemoOrder) => {
    const invoice = state.invoices.find(item => item.orderId === order.id);
    if (invoice) downloadInvoicePdf(invoice, state.invoiceSettings.defaultPrintFormat);
  };
  const cancelOrder = (order: DemoOrder) => {
    if (window.confirm(`Cancel illustrative order ${order.tokenNumber}? This will remove it from the active kitchen board.`)) {
      setOrderStatus(order.id, 'CANCELLED', 'Manager cancelled this demo order');
      setSelectedId(null);
    }
  };
  const board = (orders: DemoOrder[]) => {
    const columns = [
      { label: 'NEEDS ACCEPTANCE', statuses: ['PLACED', 'NEW'] },
      { label: 'ACCEPTED', statuses: ['ACCEPTED'] },
      { label: 'PREPARING', statuses: ['PREPARING'] },
      { label: 'READY', statuses: ['READY'] },
    ];
    return <div className="ops-board">{columns.map(column => {
      const cards = orders.filter(order => column.statuses.includes(order.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return <section className="ops-board-column" key={column.label} aria-label={`${column.label} orders`}>
        <div className="ops-column-head"><span>{column.label}</span><span className="ops-column-count">{cards.length}</span></div>
        {cards.length ? cards.map(order => <ManagerOrderCard key={order.id} order={order} now={now} target={state.prepTargetMinutes}
          onDetails={() => setSelectedId(order.id)} onNext={() => nextStatus(order)} onCancel={() => cancelOrder(order)}
          onPriority={() => setPriority(order.id, order.priority === 'high' ? 'normal' : 'high')} />) : <div className="ops-empty">No orders here</div>}
      </section>;
    })}</div>;
  };
  const requests = <section className="ops-panel">
    <div className="ops-panel-head"><div><h3>Cancellation requests</h3><p>Kitchen requests need a manager decision.</p></div><span className="ops-column-count">{cancellations.length}</span></div>
    <div className="ops-panel-body">{cancellations.length ? cancellations.map(order => <article className="ops-cancel-card" key={order.id}>
      <strong>{order.tokenNumber} · Kitchen requested cancellation</strong>
      <p>Reason: {order.cancellationReason || 'Not specified'}</p>
      <div className="ops-order-actions"><button className="ops-btn ops-btn-danger" onClick={() => resolveCancellation(order.id, true)}>Approve cancellation</button><button className="ops-btn" onClick={() => resolveCancellation(order.id, false)}>Deny & return to {order.previousStatus?.toLowerCase() || 'queue'}</button></div>
    </article>) : <div className="ops-empty">No cancellation requests.</div>}</div>
  </section>;
  const whatsappLeads = events.filter(entry => entry.event === 'whatsapp_handoff' && !entry.page.startsWith('/manager-demo') && !entry.page.startsWith('/kitchen-demo'));
  const offerViews = events.filter(entry => entry.event === 'offer_view').length;
  const offerClicks = events.filter(entry => entry.event === 'offer_click').length;
  const sectionTitle = navigation.find(item => item.id === section)?.label || 'Operations';

  return <div className="ops-app">
    <OperationsHeader role="manager" title="Manager Desk" subtitle="DEMO ORDER OPERATIONS" />
    <nav className="ops-manager-nav" aria-label="Manager sections">{navigation.map(item => <button key={item.id} onClick={() => setSection(item.id)} className={section === item.id ? 'is-active' : ''} aria-current={section === item.id ? 'page' : undefined}><item.icon size={15} /><span>{item.label}</span>{item.id === 'orders' && <small>{metrics.activeOrders}</small>}{item.id === 'kitchen' && metrics.cancellationRequests > 0 && <small className="is-urgent">{metrics.cancellationRequests}</small>}</button>)}</nav>
    <main className="ops-main">
        <div className="ops-page-heading"><div><h2>{sectionTitle}</h2><p>{section === 'inventory' ? 'Operational stock counts, purchases, wastage and adjustments · shared browser-local demo state.' : 'Website demo orders need Manager acceptance before Kitchen can start. Shared state is browser-local.'}</p></div><div className="ops-toolbar"><Link className="ops-btn" to="/owner">Manage live menu &amp; coupons</Link>{section !== 'inventory' && <button className="ops-btn ops-btn-primary" onClick={() => { if (generateOrder()) setSection('orders'); else window.alert('All menu items are unavailable. Enable an item before generating a demo order.'); }}><Plus size={15} /> Generate Demo Order</button>}<button className="ops-btn" onClick={() => { if (window.confirm('Reset this browser-local demo? This removes demo orders, purchases, expenses, stock adjustments, wastage, availability, offer state, activity and browser analytics.')) { resetDemo(); setSelectedId(null); setSection('operations'); } }}><RotateCcw size={14} /> Reset Demo</button></div></div>
      {section === 'operations' && <>
        <div className="ops-kpis">
          {[
            { label: 'Orders in Queue', value: metrics.waitingOrders, Icon: ListChecks },
            { label: 'Currently Preparing', value: metrics.preparingOrders, Icon: ChefHat },
            { label: 'Ready for Pickup', value: metrics.readyOrders, Icon: BadgeCheck },
            { label: 'Average Prep Time', value: `${metrics.averagePrepMinutes}m`, Icon: Clock3 },
            { label: 'Longest Waiting', value: `${metrics.longestWaitMinutes}m`, Icon: BellRing },
            { label: 'Kitchen Load', value: metrics.load, Icon: Activity },
          ].map(({ label, value, Icon }) => <div className="ops-kpi" key={label}><div className="ops-kpi-label"><span>{label}</span><Icon size={15} /></div><strong>{value}</strong><small>Calculated from demo orders</small></div>)}
        </div>
        <div className="ops-grid"><div><section className="ops-panel"><div className="ops-panel-head"><div><h3>Live order board</h3><p>Orders move between Manager and Kitchen instantly across tabs.</p></div><span className="ops-status ops-status-new">{metrics.activeOrders} active</span></div>{board(active)}</section></div><div>{requests}<section className="ops-panel"><div className="ops-panel-head"><div><h3>Recent activity</h3><p>Changes to illustrative operations.</p></div><button className="ops-btn" onClick={() => setSection('activity')}>View all</button></div><EventFeed activity={state.activity} limit={6} /></section></div></div>
      </>}
      {section === 'orders' && <>
         <section className="ops-panel"><div className="ops-panel-head"><div><h3>Orders in motion</h3><p>Placed orders wait for Manager acceptance; only accepted orders enter the Kitchen queue.</p></div><span className="ops-status">{metrics.activeOrders} active</span></div>{board(active)}</section>
         <section className="ops-panel"><div className="ops-panel-head"><div><h3>All demo orders</h3><p>Website orders are browser-local. No payments or live restaurant notifications are involved.</p></div><select className="ops-filter-select" aria-label="Filter orders by status" value={orderFilter} onChange={event => setOrderFilter(event.target.value)}><option value="all">All statuses</option><option value="PLACED">Placed</option><option value="NEW">New</option><option value="ACCEPTED">Accepted</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option><option value="CANCEL_REQUESTED">Cancellation requested</option></select></div><div className="ops-list">{state.orders.filter(order => orderFilter === 'all' || order.status === orderFilter).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(order => <div className="ops-list-row" key={order.id}><div><strong>{order.tokenNumber}</strong><small>{order.items.map(line => `${line.quantity}× ${line.name}`).join(', ')}</small></div><span>{sourceName(order.source)}</span><OrderStatusPill status={order.status} /><button className="ops-btn" onClick={() => setSelectedId(order.id)}>Details</button></div>)}</div></section>
        {requests}
      </>}
      {section === 'inventory' && <ManagerInventoryControls />}
      {section === 'kitchen' && <div className="ops-grid"><section className="ops-panel"><div className="ops-panel-head"><div><h3>Kitchen at a glance</h3><p>Shared synthetic order queue, not a live KDS integration.</p></div><Link className="ops-btn ops-btn-primary" to="/kitchen-demo?demo=1">Open Kitchen Display <ArrowRight size={14} /></Link></div><div className="ops-panel-body"><div className="ops-status-summary"><span className="ops-status ops-status-new">{metrics.waitingOrders} waiting</span><span className="ops-status ops-status-preparing">{metrics.preparingOrders} preparing</span><span className="ops-status ops-status-ready">{metrics.readyOrders} ready</span><span className="ops-status ops-status-cancel_requested">{metrics.cancellationRequests} cancellations requested</span></div></div>{board(active)}</section><div>{requests}<section className="ops-panel"><div className="ops-panel-head"><h3>Preparation target</h3></div><div className="ops-setting-row"><span>Minutes before an order is highlighted as late</span><input type="number" min="5" max="30" value={state.prepTargetMinutes} onChange={event => setPrepTargetMinutes(Number(event.target.value))} aria-label="Preparation target in minutes" /></div><div className="ops-footnote">This target is a demo control. It does not change actual kitchen procedures.</div></section></div></div>}
      {section === 'availability' && <section className="ops-panel"><div className="ops-panel-head"><div><h3>Menu availability</h3><p>Updates the public demo menu and Ask Monty across tabs. This is not live inventory.</p></div><SlidersHorizontal size={17} /></div><div className="ops-list">{menuItems.map(item => <div className="ops-list-row" key={item.id}><div><strong>{item.name}</strong><small>{categories.find(category => category.id === item.category)?.name} · {price(item.price)}</small></div><span>{state.availability[item.id]?.available !== false ? 'Currently available' : 'Currently unavailable'}</span><span className="ops-source">Demo only</span><button className={`ops-toggle ${state.availability[item.id]?.available !== false ? 'is-on' : ''}`} type="button" aria-label={`${item.name}: ${state.availability[item.id]?.available !== false ? 'mark unavailable' : 'mark available'}`} aria-pressed={state.availability[item.id]?.available !== false} onClick={() => setItemAvailable(item.id, state.availability[item.id]?.available === false)}><i className="ops-toggle-dot" />{state.availability[item.id]?.available !== false ? 'AVAILABLE' : 'UNAVAILABLE'}</button></div>)}</div></section>}
      {section === 'offers' && <section className="ops-panel"><div className="ops-panel-head"><div><h3>Demo offer control</h3><p>Illustrative sample promotion only; no real offer is confirmed.</p></div><Tag size={17} /></div><div className="ops-offer-control"><div className="ops-offer-card"><h4>{state.offer.name}</h4><p>Use this switch to demonstrate operational control. It does not publish an offer or create a campaign.</p><p>Browser-local offer views: {offerViews} · clicks: {offerClicks}. These are not historical campaign metrics.</p></div><button className={`ops-toggle ${state.offer.active ? 'is-on' : ''}`} type="button" aria-pressed={state.offer.active} onClick={() => setOfferActive(!state.offer.active)}><i className="ops-toggle-dot" />{state.offer.active ? 'DEMO ENABLED' : 'DEMO DISABLED'}</button></div></section>}
      {section === 'whatsapp' && <section className="ops-panel"><div className="ops-panel-head"><div><h3>WhatsApp handoff leads</h3><p>Browser-local website interactions, not confirmed restaurant orders.</p></div><MessageCircle size={17} /></div><p className="ops-lead-note"><strong>WhatsApp Lead ≠ Demo Order.</strong> A handoff records that someone chose to open a prefilled message. There is no WhatsApp Business or POS integration, and sending the message is not confirmed.</p>{whatsappLeads.length ? <div className="ops-list">{whatsappLeads.slice(0, 30).map(lead => <div className="ops-list-row" key={lead.id}><div><strong>WhatsApp Lead</strong><small>{timeLabel(lead.timestamp)} · {lead.page}</small></div><span>Source: {String(lead.properties.source || 'website').replaceAll('_', ' ')}</span><span className="ops-status">Handoff intent</span><span>{leadItems(lead.properties)}</span></div>)}</div> : <div className="ops-empty"><strong>No handoffs from this browser yet.</strong>Open an order draft on the customer site and continue to WhatsApp to see a lead here.</div>}</section>}
      {section === 'activity' && <section className="ops-panel"><div className="ops-panel-head"><div><h3>Operations activity</h3><p>Action history for this local prototype state.</p></div><span className="ops-status">{state.activity.length} events</span></div><EventFeed activity={state.activity} /></section>}
       <p className="ops-footnote">Demo Operations · website orders and staff actions are illustrative and saved only in this browser. They do not reach Monty's staff, POS or kitchen hardware.</p>
    </main>
    {selected && <OrderDetails order={selected} invoice={state.invoices.find(invoice => invoice.orderId === selected.id)} onClose={() => setSelectedId(null)} onNext={() => nextStatus(selected)} onPriority={() => setPriority(selected.id, selected.priority === 'high' ? 'normal' : 'high')} onCancel={() => cancelOrder(selected)}
      onViewBill={() => showInvoice(selected)} onPrintBill={() => showInvoice(selected, true)} onDownloadBill={() => downloadBill(selected)} />}
    {selectedInvoice && <InvoicePreviewDialog key={selectedInvoice.id} invoice={selectedInvoice} defaultFormat={state.invoiceSettings.defaultPrintFormat} autoPrint={autoPrintInvoiceId === selectedInvoice.id} onClose={() => { setInvoiceId(null); setAutoPrintInvoiceId(null); }} />}
  </div>;
}