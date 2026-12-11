import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CircleAlert, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAnalytics } from '../analytics';
import { useCart } from '../cart';
import { menuItems, price } from '../data';
import { useOperations, type DemoOrder, type OrderStatus, type OrderType } from '../operations';
import { invoiceMoney } from '../invoices';
import './order-flow.css';
import ProductMedia from '../components/ProductMedia';
import { InvoicePreviewDialog } from '../components/invoices/InvoicePreviewDialog';
import { api } from '../catalog-types';

export function CartPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const { search } = useLocation();
  const demoQuery = new URLSearchParams(search).get('demo') === '1' ? '?demo=1' : '';
  const { track } = useAnalytics();
  const [couponInput, setCouponInput] = useState(cart.couponCode);

  function beginCheckout() {
    if (!cart.lines.length || (cart.couponCode && cart.couponStatus !== 'applied') || (!demoQuery && cart.couponCode)) return;
    track('checkout_started', { itemCount: cart.getItemCount(), subtotal: cart.getSubtotal(), discount: demoQuery ? cart.couponDiscount : 0, total: demoQuery ? cart.getTotal() : cart.getSubtotal() });
    navigate(`/checkout${demoQuery}`);
  }

  return <main className="order-flow">
    <div className="container order-flow-container">
      <Link className="order-back-link" to={`/menu${demoQuery}`}><ArrowLeft size={16} /> Continue browsing</Link>
      <div className="order-flow-heading"><span className="eyebrow">YOUR MONTY'S ORDER</span><h1>THE CART.</h1><p>Review your items and quantities before placing your order.</p></div>
      {!cart.lines.length ? <section className="order-empty-card">
        <ShoppingBag size={28} /><h2>Your cart is empty.</h2><p>Pick something from the menu to start an order.</p><Link className="btn btn-maroon" to="/menu">Browse the menu <ArrowRight size={17} /></Link>
      </section> : <div className="order-layout">
        <section className="order-lines-card" aria-label="Cart items">
          {cart.lines.map(line => <article className="order-cart-line" key={line.menuItemId}>
            <ProductMedia item={line.item} />
            <div className="order-cart-info">
              <h2>{line.item.name}</h2><span>{price(line.item.price)} each</span>
              {!line.available && <strong className="order-unavailable" role="status">Currently unavailable — choose another item before placing this order.</strong>}
              <div className="order-line-controls">
                <div className="order-quantity-control" aria-label={`Quantity for ${line.item.name}`}>
                  <button type="button" aria-label={`Decrease ${line.item.name} quantity`} disabled={line.quantity <= 1} onClick={() => cart.decrementQuantity(line.menuItemId)}><Minus size={15} /></button>
                  <span>{line.quantity}</span>
                  <button type="button" aria-label={`Increase ${line.item.name} quantity`} disabled={line.quantity >= 20} onClick={() => cart.incrementQuantity(line.menuItemId)}><Plus size={15} /></button>
                </div>
                <button type="button" className="order-remove" onClick={() => cart.removeItem(line.menuItemId)}><Trash2 size={14} /> Remove</button>
              </div>
            </div>
            <strong className="order-line-subtotal">{price(line.subtotal)}</strong>
          </article>)}
        </section>
        <aside className="order-summary-card">
          <span className="eyebrow">{demoQuery ? 'DEMO CHECKOUT' : 'LIVE ORDER'}</span><h2>Order summary</h2>
          <div className="order-summary-row"><span>Subtotal</span><strong>{invoiceMoney(cart.getSubtotal())}</strong></div>
          {demoQuery && cart.couponDiscount > 0 && <div className="order-summary-row order-discount-row"><span>Coupon {cart.couponCode}</span><strong>−{invoiceMoney(cart.couponDiscount)}</strong></div>}
          {demoQuery && cart.taxLines.map(line => <div className="order-summary-row" key={line.name}><span>{line.name} ({line.rate}%)</span><strong>{invoiceMoney(line.amount)}</strong></div>)}
          <div className="order-summary-row order-summary-total"><span>Total</span><strong>{invoiceMoney(demoQuery ? cart.getTotal() : cart.getSubtotal())}</strong></div>
          {demoQuery && <form className="order-coupon-form" onSubmit={event => { event.preventDefault(); cart.applyCouponCode(couponInput); }}>
            <label htmlFor="cart-coupon-code">Have a coupon code?</label>
            <div className="order-coupon-controls">
              <input id="cart-coupon-code" value={couponInput} onChange={event => setCouponInput(event.target.value.toUpperCase())} maxLength={32} placeholder="Enter code" autoComplete="off" />
              <button className="order-coupon-apply" type="submit" disabled={!couponInput.trim() || cart.couponStatus === 'checking'}>{cart.couponStatus === 'checking' ? 'Checking…' : 'Apply'}</button>
            </div>
            {cart.couponStatus === 'applied' && <p className="order-coupon-message is-success" role="status">{cart.couponCode} applied — you save {price(cart.couponDiscount)}.</p>}
            {cart.couponStatus === 'checking' && <p className="order-coupon-message" role="status">Checking this code against your cart…</p>}
            {cart.couponError && <p className="order-coupon-message is-error" role="alert">{cart.couponError}</p>}
            {cart.couponCode && <button className="order-coupon-remove" type="button" onClick={() => { cart.removeCouponCode(); setCouponInput(''); }}>Remove applied code</button>}
          </form>}
          {!demoQuery && cart.couponCode && <div className="order-coupon-message is-error" role="status">This demo coupon cannot be used for live checkout. <button type="button" className="order-coupon-remove" onClick={() => { cart.removeCouponCode(); setCouponInput(''); }}>Remove coupon</button></div>}
          <p className="order-demo-note">{demoQuery ? 'No payment is collected. This creates a browser-local demo order for the Manager, Kitchen and Owner views.' : 'Live website order. No payment is collected; the restaurant will confirm your order.'}</p>
          <button className="btn btn-gold order-primary-action" type="button" onClick={beginCheckout} disabled={Boolean((cart.couponCode && cart.couponStatus !== 'applied') || (!demoQuery && cart.couponCode))}>Continue to checkout <ArrowRight size={18} /></button>
          <button className="order-clear-cart" type="button" onClick={cart.clearCart}>Clear cart</button>
           {!demoQuery && <Link className="order-back-link" to="/redeem">Have a live coupon? Check a WhatsApp discount request.</Link>}
        </aside>
      </div>}
    </div>
  </main>;
}

export function CheckoutPage() {
  const cart = useCart();
  const { createWebsiteOrder, isAvailable } = useOperations();
  const navigate = useNavigate();
  const { search } = useLocation();
  const demoQuery = new URLSearchParams(search).get('demo') === '1' ? '?demo=1' : '';
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('pickup');
  const [tableInfo, setTableInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const requestId = useRef<string | null>(null);
  const requestFingerprint = useRef('');

  const unavailableItems = cart.lines.filter(line => !isAvailable(line.menuItemId));
  const couponReady = !cart.couponCode || cart.couponStatus === 'applied';
  const availableToPlace = cart.lines.length > 0 && unavailableItems.length === 0 && couponReady && (Boolean(demoQuery) || !cart.couponCode) && !placing;

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!cart.lines.length) {
      setError('Your cart is empty. Add a menu item before placing an order.');
      return;
    }
    if (!couponReady) {
      setError('Wait for the coupon code to finish checking, or remove it before continuing.');
      return;
    }
    if (!demoQuery && cart.couponCode) {
      setError('Remove the demo coupon before placing a live website order.');
      return;
    }
    const currentlyUnavailable = cart.lines.filter(line => !isAvailable(line.menuItemId));
    if (currentlyUnavailable.length) {
      setError(`${currentlyUnavailable.map(line => line.item.name).join(', ')} ${currentlyUnavailable.length === 1 ? 'is' : 'are'} currently unavailable. Remove or replace ${currentlyUnavailable.length === 1 ? 'it' : 'them'} before placing your order.`);
      return;
    }
    setPlacing(true);
    try {
      let orderId: string;
      let trackingHash = '';
      if (demoQuery) {
        const order = createWebsiteOrder({ items: cart.items, customerName, orderType, tableInfo, notes });
        orderId = order.id;
      } else {
        const fingerprint = JSON.stringify({ items: cart.items, customerName, orderType, tableInfo, notes });
        if (requestFingerprint.current !== fingerprint) {
          requestId.current = crypto.randomUUID();
          requestFingerprint.current = fingerprint;
        }
        const result = await api<{ order: DemoOrder; accessToken: string }>('/api/public/orders', {
          method: 'POST',
          body: JSON.stringify({ requestId: requestId.current, items: cart.items, customerName, orderType, tableInfo, notes }),
        });
        orderId = result.order.id;
        trackingHash = `#access=${encodeURIComponent(result.accessToken)}`;
      }
      cart.clearCart();
      navigate(`/order/${encodeURIComponent(orderId)}${demoQuery}${trackingHash}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The order could not be placed. Please review the cart and try again.');
      setPlacing(false);
    }
  }

  if (!cart.lines.length) return <main className="order-flow"><div className="container order-flow-container">
    <Link className="order-back-link" to={`/cart${demoQuery}`}><ArrowLeft size={16} /> Back to cart</Link>
    <section className="order-empty-card"><ShoppingBag size={28} /><h1>No items to check out.</h1><p>Add something from the menu first.</p><Link className="btn btn-maroon" to={`/menu${demoQuery}`}>Browse the menu</Link></section>
  </div></main>;

  return <main className="order-flow">
    <div className="container order-flow-container">
      <Link className="order-back-link" to={`/cart${demoQuery}`}><ArrowLeft size={16} /> Back to cart</Link>
      <div className="order-flow-heading"><span className="eyebrow">NO PAYMENT REQUIRED</span><h1>{demoQuery ? 'DEMO CHECKOUT.' : 'CHECKOUT.'}</h1><p>{demoQuery ? 'Just the details needed to route this order through the demo workflow.' : 'Your order will be saved securely and routed to the restaurant team.'}</p></div>
      <div className="order-layout">
        <form className="order-checkout-card" onSubmit={placeOrder}>
          <label className="order-field">Display name <span>Optional</span>
            <input value={customerName} maxLength={60} onChange={event => setCustomerName(event.target.value)} placeholder="Guest" autoComplete="nickname" />
            <small>A first name or nickname is enough. No phone number or email is needed.</small>
          </label>
          <fieldset className="order-type-fieldset">
            <legend>Order type</legend>
            <label className={`order-type-choice ${orderType === 'pickup' ? 'is-selected' : ''}`}><input type="radio" name="orderType" value="pickup" checked={orderType === 'pickup'} onChange={() => setOrderType('pickup')} /><span><strong>Pickup</strong><small>Collect from Monty's</small></span></label>
            <label className={`order-type-choice ${orderType === 'dine_in' ? 'is-selected' : ''}`}><input type="radio" name="orderType" value="dine_in" checked={orderType === 'dine_in'} onChange={() => setOrderType('dine_in')} /><span><strong>Dine-in</strong><small>Eat at the restaurant</small></span></label>
          </fieldset>
          {orderType === 'dine_in' && <label className="order-field">Table or token <span>Optional</span><input value={tableInfo} maxLength={40} onChange={event => setTableInfo(event.target.value)} placeholder="e.g. Table 4" /></label>}
          <label className="order-field">Order note <span>Optional</span><textarea value={notes} maxLength={300} onChange={event => setNotes(event.target.value)} rows={3} placeholder="Anything the kitchen should know?" /></label>
          {unavailableItems.length > 0 && <div className="order-error" role="alert"><CircleAlert size={18} /><span>{unavailableItems.map(line => line.item.name).join(', ')} currently unavailable. Remove or replace these items before placing the order.</span></div>}
          {error && <div className="order-error" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
          <button className="btn btn-gold order-primary-action" type="submit" disabled={!availableToPlace}>{placing ? 'Placing order…' : 'Place order'} <ArrowRight size={18} /></button>
        </form>
        <aside className="order-summary-card">
          <span className="eyebrow">YOUR ORDER</span><h2>Summary</h2>
          {cart.lines.map(line => <div className="order-summary-row" key={line.menuItemId}><span>{line.quantity} × {line.item.name}</span><strong>{price(line.subtotal)}</strong></div>)}
          <div className="order-summary-row"><span>Subtotal</span><strong>{invoiceMoney(cart.getSubtotal())}</strong></div>
           {demoQuery && cart.couponDiscount > 0 && <div className="order-summary-row order-discount-row"><span>Coupon {cart.couponCode}</span><strong>−{invoiceMoney(cart.couponDiscount)}</strong></div>}
           {demoQuery && cart.taxLines.map(line => <div className="order-summary-row" key={line.name}><span>{line.name} ({line.rate}%)</span><strong>{invoiceMoney(line.amount)}</strong></div>)}
           <div className="order-summary-row order-summary-total"><span>Total</span><strong>{invoiceMoney(demoQuery ? cart.getTotal() : cart.getSubtotal())}</strong></div>
          <p className="order-demo-note">{demoQuery ? 'This is a demo order only. No payment, POS submission, or live restaurant notification is involved.' : 'No payment is collected here. Your order will appear in the live Manager and Kitchen queue.'}</p>
        </aside>
      </div>
    </div>
  </main>;
}

const progressSteps: Array<{ status: OrderStatus; label: string }> = [
  { status: 'PLACED', label: 'Order received' },
  { status: 'ACCEPTED', label: 'Accepted by Manager' },
  { status: 'PREPARING', label: 'In the kitchen' },
  { status: 'READY', label: 'Ready' },
  { status: 'COMPLETED', label: 'Completed' },
];
const progressIndex: Partial<Record<OrderStatus, number>> = {
  PLACED: 0, NEW: 0, ACCEPTED: 1, PREPARING: 2, READY: 3, COMPLETED: 4,
};

function statusMessage(order: DemoOrder): string {
  switch (order.status) {
    case 'PLACED':
    case 'NEW': return 'Your order has been received. The Manager will review it shortly.';
    case 'ACCEPTED': return 'Order accepted. The kitchen will start shortly.';
    case 'PREPARING': return 'Your order is being prepared.';
    case 'READY': return order.orderType === 'dine_in' ? 'Your order is ready at your table.' : 'Your order is ready for pickup.';
    case 'COMPLETED': return "Thanks for ordering from Monty's.";
    case 'CANCEL_REQUESTED': return 'The team is reviewing a request to cancel this order.';
    case 'CANCELLED': return 'This demo order was cancelled.';
  }
}

function timestampLabel(value?: string): string {
  return value ? new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
}

export function OrderTrackingPage() {
  const { orderId = '' } = useParams();
  const location = useLocation();
  const { search } = location;
  const demoQuery = new URLSearchParams(search).get('demo') === '1' ? '?demo=1' : '';
  const { state } = useOperations();
  const { track } = useAnalytics();
  const accessToken = new URLSearchParams(location.hash.slice(1)).get('access') || '';
  const [liveOrder, setLiveOrder] = useState<DemoOrder | null>(null);
  const [liveError, setLiveError] = useState('');
  const [readyNotification, setReadyNotification] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const previousStatus = useRef<OrderStatus | null>(null);
  const previousOrderId = useRef('');
  const demoOrder = state.orders.find(item => item.id === orderId);
  const order = demoQuery ? demoOrder : liveOrder;

  useEffect(() => {
    if (demoQuery || !accessToken || !orderId) return;
    let active = true;
    setLiveOrder(null);
    setLiveError('');
    const refresh = async () => {
      try {
        const result = await api<{ order: DemoOrder }>(`/api/public/orders/${encodeURIComponent(orderId)}`, {
          headers: { 'X-Order-Access-Token': accessToken },
          cache: 'no-store',
        });
        if (active) { setLiveOrder(result.order); setLiveError(''); }
      } catch (cause) {
        if (active) setLiveError(cause instanceof Error ? cause.message : 'Order status is temporarily unavailable.');
      }
    };
    void refresh();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 4000);
    window.addEventListener('focus', refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [accessToken, demoQuery, orderId]);

  useEffect(() => {
    if (!order) return;
    if (previousOrderId.current && previousOrderId.current !== order.id) previousStatus.current = null;
    if (previousStatus.current && previousStatus.current !== 'READY' && order.status === 'READY' && order.source === 'website') {
      setReadyNotification(true);
      track('customer_ready_notification', { orderId: order.id, orderToken: order.tokenNumber, source: 'website' });
    }
    previousOrderId.current = order.id;
    previousStatus.current = order.status;
  }, [order, track]);

  if (!order) return <main className="order-flow"><div className="container order-flow-container">
    <section className="order-empty-card"><CircleAlert size={28} /><h1>{liveError ? 'Order tracking unavailable.' : 'Loading order…'}</h1><p role={liveError ? 'alert' : 'status'}>{liveError || (demoQuery ? 'This order may have been reset in the demo.' : accessToken ? 'Checking your order status…' : 'This tracking link is missing its private access token.')}</p><Link className="btn btn-maroon" to={`/menu${demoQuery}`}>Back to menu</Link></section>
  </div></main>;

  const stage = progressIndex[order.status] ?? -1;
  const invoice = state.invoices.find(item => item.orderId === order.id);
  const timeline = [
    { label: 'Order received', at: order.createdAt },
    { label: 'Accepted by Manager', at: order.acceptedAt },
    { label: 'Preparation started', at: order.preparationStartedAt },
    { label: 'Marked ready', at: order.readyAt },
    { label: 'Completed by Manager', at: order.completedAt },
  ].filter(item => item.at);

  return <>
  <main className="order-flow">
    <div className="container order-flow-container order-tracking-container">
      <Link className="order-back-link" to={`/menu${demoQuery}`}><ArrowLeft size={16} /> Back to the menu</Link>
      {readyNotification && <aside className="order-ready-toast" role="status" aria-live="polite"><span><Check size={17} /> Order {order.tokenNumber} is ready</span><span>{statusMessage(order)}</span><button type="button" aria-label="Dismiss ready notification" onClick={() => setReadyNotification(false)}><X size={16} /></button></aside>}
      <section className={`order-tracking-hero order-state-${order.status.toLowerCase()}`}>
        <span className="eyebrow">{demoQuery ? 'DEMO ORDER' : 'LIVE WEBSITE ORDER · PAYMENT NOT COLLECTED'}</span>
        <span className="order-token">{order.tokenNumber}</span>
        <h1>{order.status === 'READY' ? 'ORDER READY' : order.status === 'COMPLETED' ? 'ORDER COMPLETED' : order.status === 'CANCELLED' ? 'ORDER CANCELLED' : 'ORDER TRACKING'}</h1>
        <p>{statusMessage(order)}</p>
        <div className="order-id-line">Order ID: <code>{order.id}</code></div>
      </section>
      {order.status === 'CANCEL_REQUESTED' || order.status === 'CANCELLED' ? <div className="order-error order-cancel-state" role="status"><CircleAlert size={18} /><span>{order.cancellationReason || statusMessage(order)}</span></div> : <ol className="order-progress" aria-label="Order progress">
        {progressSteps.map((step, index) => {
          const completed = stage >= index;
          const current = stage === index;
          const time = step.status === 'PLACED' ? order.createdAt
            : step.status === 'ACCEPTED' ? order.acceptedAt
              : step.status === 'PREPARING' ? order.preparationStartedAt
                : step.status === 'READY' ? order.readyAt : order.completedAt;
          return <li key={step.status} className={`${completed ? 'is-complete' : ''} ${current ? 'is-current' : ''}`}>
            <span className="order-step-marker">{completed ? <Check size={14} /> : index + 1}</span>
            <span className="order-step-copy"><strong>{step.label}</strong>{time && <time dateTime={time}>{timestampLabel(time)}</time>}</span>
          </li>;
        })}
      </ol>}
      <section className="order-tracking-summary">
        <div className="order-summary-head"><div><span className="eyebrow">ORDER SUMMARY</span><h2>{order.orderType === 'dine_in' ? 'Dine-in' : order.orderType === 'pickup' ? 'Pickup' : 'Demo order'}</h2></div><strong>{invoiceMoney(order.total)}</strong></div>
        <ul>{order.items.map(line => <li key={line.menuItemId}><span>{line.quantity} × {line.name}</span><span>{price(line.subtotal ?? (line.unitPrice ?? menuItems.find(item => item.id === line.menuItemId)?.price ?? 0) * line.quantity)}</span></li>)}</ul>
        {order.subtotal !== undefined && <div className="order-summary-row"><span>Subtotal</span><strong>{invoiceMoney(order.subtotal)}</strong></div>}
        {order.discount !== undefined && order.discount > 0 && <div className="order-summary-row order-discount-row"><span>Coupon {order.couponCode}</span><strong>−{invoiceMoney(order.discount)}</strong></div>}
        {order.taxLines?.map(line => <div className="order-summary-row" key={line.name}><span>{line.name} ({line.rate}%)</span><strong>{invoiceMoney(line.amount)}</strong></div>)}
        {(order.deliveryCharge ?? 0) > 0 && <div className="order-summary-row"><span>Delivery</span><strong>{invoiceMoney(order.deliveryCharge!)}</strong></div>}
        {order.otherCharges?.map(charge => <div className="order-summary-row" key={charge.label}><span>{charge.label}</span><strong>{invoiceMoney(charge.amount)}</strong></div>)}
        {order.subtotal !== undefined && <div className="order-summary-row order-summary-total"><span>Total</span><strong>{invoiceMoney(order.total)}</strong></div>}
        {order.notes && <p className="order-tracking-note"><strong>Order note:</strong> {order.notes}</p>}
        {order.status === 'COMPLETED' && <p className="order-completed-thanks">Thanks for ordering from Monty’s. Enjoy your meal.</p>}
      </section>
      {demoQuery && invoice && <div className="order-invoice-action"><button type="button" className="btn btn-gold" onClick={() => setShowInvoice(true)}>{invoice.status === 'FINAL' ? 'View final bill' : invoice.status === 'CANCELLED' ? 'View cancelled receipt' : 'View order receipt'}</button><span>{invoice.invoiceNumber} · payment not recorded</span></div>}
      {timeline.length > 0 && <section className="order-tracking-history"><h2>Order activity</h2><ol>{timeline.map(entry => <li key={entry.label}><span>{entry.label}</span><time dateTime={entry.at}>{timestampLabel(entry.at)}</time></li>)}</ol></section>}
      <p className="order-demo-note">{demoQuery ? 'Demo status is saved in this browser and updates when the Manager or Kitchen demo changes the order.' : 'Live status refreshes from the restaurant order system.'}</p>
    </div>
  </main>
  {demoQuery && showInvoice && invoice && <InvoicePreviewDialog key={invoice.id} invoice={invoice} defaultFormat={state.invoiceSettings.defaultPrintFormat} onClose={() => setShowInvoice(false)} />}
  </>;
}