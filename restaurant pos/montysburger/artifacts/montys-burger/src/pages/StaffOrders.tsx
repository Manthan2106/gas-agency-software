import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ChefHat, CircleDot, ClipboardList, Plus, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { invoiceMoney } from '../invoices';
import { useLiveOrders, type LiveOrder } from '../live-orders';
import type { OrderStatus } from '../operations';
import { useCatalog } from '../catalog';
import { OrderAge, OrderLines, OrderStatusPill, sourceName, timeLabel } from '../operations-ui';

function StaffFrame({ role, children }: { role: 'manager' | 'kitchen'; children: ReactNode }) {
  const manager = role === 'manager';
  return <div className="ops-app ops-live-app">
    <div className="ops-live-banner" role="status">
      <span><Store size={15} /> LIVE STAFF OPERATIONS</span>
      <strong>Database-backed orders · separate from browser demo records</strong>
      <span className="ops-live-indicator"><CircleDot size={12} /> Refreshes across devices</span>
    </div>
    <header className="ops-topbar ops-live-topbar">
      <Link className="ops-brand" to="/" aria-label="Monty's customer site"><span className="ops-brand-mark">M</span><span>MONTY'S<small>LIVE OPERATIONS</small></span></Link>
      <div className="ops-top-title"><span>{manager ? 'LIVE ORDER MANAGEMENT' : 'LIVE PREPARATION BOARD'}</span><h1>{manager ? 'Manager Desk' : "Monty's Kitchen"}</h1></div>
      <nav className="ops-live-nav" aria-label="Staff workspaces">
        <Link className={manager ? 'is-current' : ''} to="/manager">Manager</Link>
        <Link className={!manager ? 'is-current' : ''} to="/kitchen">Kitchen</Link>
        <Link to={manager ? '/manager-demo?demo=1' : '/kitchen-demo?demo=1'}>Browser demo</Link>
      </nav>
    </header>
    {children}
  </div>;
}

function LiveOrderCard({
  order, now, onStatus, onPriority, onCancel, busy,
}: {
  order: LiveOrder;
  now: number;
  onStatus?: (status: OrderStatus) => void;
  onPriority?: () => void;
  onCancel?: () => void;
  busy: boolean;
}) {
  const next = {
    NEW: ['ACCEPTED', 'Accept order'],
    PLACED: ['ACCEPTED', 'Accept order'],
    READY: ['COMPLETED', 'Mark completed'],
  } as const;
  const action = order.status in next ? next[order.status as keyof typeof next] : undefined;
  return <article className={`ops-order-card ${order.priority === 'high' ? 'is-priority' : ''}`}>
    <div className="ops-order-card-top"><strong className="ops-token">{order.tokenNumber}</strong><OrderAge order={order} now={now} /></div>
    <div className="ops-card-meta"><OrderStatusPill status={order.status} /><span className="ops-source">{sourceName(order.source)}</span>{order.priority === 'high' && <span className="ops-high-priority">High priority</span>}</div>
    <OrderLines order={order} />
    <div className="ops-order-total"><span>Live order total · payment not recorded here</span><strong>{invoiceMoney(order.total)}</strong></div>
    <div className="ops-live-order-meta">
      {order.customerName && <span>{order.customerName}</span>}
      <span>{order.orderType === 'dine_in' ? `Dine-in${order.tableInfo ? ` · ${order.tableInfo}` : ''}` : 'Pickup'}</span>
      <time dateTime={order.createdAt}>{timeLabel(order.createdAt)}</time>
    </div>
    {order.notes && <p className="ops-live-order-note"><strong>Order note:</strong> {order.notes}</p>}
    <div className="ops-order-actions">
      {action && onStatus && <button className="ops-btn ops-btn-primary" disabled={busy} onClick={() => onStatus(action[0])}>{action[1]}</button>}
      {onPriority && !['COMPLETED', 'CANCELLED'].includes(order.status) && <button className="ops-btn" disabled={busy} onClick={onPriority}>{order.priority === 'high' ? 'Normal priority' : 'Prioritize'}</button>}
      {onCancel && !['COMPLETED', 'CANCELLED', 'CANCEL_REQUESTED'].includes(order.status) && <button className="ops-btn ops-btn-danger" disabled={busy} onClick={onCancel}>Cancel</button>}
    </div>
  </article>;
}

function LoadingOrEmpty({ loading, empty }: { loading: boolean; empty: string }) {
  return <div className="ops-empty">{loading ? 'Loading live orders…' : empty}</div>;
}

export function LiveManagerPage() {
  const { orders, loading, error, refresh, createOrder, updateStatus, resolveCancellation, setPriority } = useLiveOrders('manager');
  const { products } = useCatalog();
  const [selectedItemId, setSelectedItemId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [source, setSource] = useState<'counter' | 'whatsapp' | 'delivery'>('counter');
  const [orderType, setOrderType] = useState<'pickup' | 'dine_in'>('pickup');
  const [tableInfo, setTableInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [now, setNow] = useState(Date.now());
  const active = orders.filter(order => !['COMPLETED', 'CANCELLED'].includes(order.status));
  const cancellationRequests = orders.filter(order => order.status === 'CANCEL_REQUESTED');
  const activeByStatus = (status: OrderStatus) => active.filter(order => order.status === status);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function run(order: LiveOrder, action: () => Promise<unknown>): Promise<boolean> {
    setBusyId(order.id);
    try { await action(); return true; } catch { return false; /* the queue displays the server's error */ }
    finally { setBusyId(''); }
  }

  async function submitNewOrder(event: FormEvent) {
    event.preventDefault();
    const item = products.find(product => product.id === selectedItemId);
    if (!item || item.available === false) return;
    setCreating(true);
    try {
      await createOrder({
        source,
        customerName,
        orderType,
        tableInfo: orderType === 'dine_in' ? tableInfo : undefined,
        notes,
        items: [{ menuItemId: item.id, quantity }],
      });
      setCustomerName('');
      setNotes('');
      setTableInfo('');
      setQuantity(1);
    } catch { /* the queue displays the server's error */ }
    finally { setCreating(false); }
  }

  const columns = [
    { title: 'NEEDS ACCEPTANCE', status: ['NEW', 'PLACED'] as OrderStatus[] },
    { title: 'ACCEPTED', status: ['ACCEPTED'] as OrderStatus[] },
    { title: 'PREPARING', status: ['PREPARING'] as OrderStatus[] },
    { title: 'READY', status: ['READY'] as OrderStatus[] },
  ];

  return <StaffFrame role="manager">
    <main className="ops-main ops-live-main">
      <div className="ops-page-heading">
        <div><h2>Live order queue</h2><p>Orders entered by staff are stored in the shared database and visible to Manager and Kitchen accounts.</p></div>
        <button className="ops-btn" onClick={() => void refresh()}>Refresh orders</button>
      </div>
      <div className="ops-kpis ops-live-kpis">
        <div className="ops-kpi"><div className="ops-kpi-label"><span>Active live orders</span><ClipboardList size={15} /></div><strong>{active.length}</strong><small>Shared across staff devices</small></div>
        <div className="ops-kpi"><div className="ops-kpi-label"><span>Awaiting acceptance</span></div><strong>{activeByStatus('NEW').length + activeByStatus('PLACED').length}</strong><small>Manager action</small></div>
        <div className="ops-kpi"><div className="ops-kpi-label"><span>In kitchen</span><ChefHat size={15} /></div><strong>{activeByStatus('ACCEPTED').length + activeByStatus('PREPARING').length}</strong><small>Kitchen action</small></div>
        <div className="ops-kpi"><div className="ops-kpi-label"><span>Cancellation requests</span></div><strong>{cancellationRequests.length}</strong><small>Needs manager decision</small></div>
      </div>

      {error && <div className="ops-live-error" role="alert"><span>{error}</span><button className="ops-btn" onClick={() => void refresh()}>Try again</button></div>}

      <div className="ops-live-create-grid">
        <section className="ops-panel">
          <div className="ops-panel-head"><div><h3>Enter a confirmed staff order</h3><p>For counter, WhatsApp, or delivery orders received by the restaurant.</p></div><Plus size={17} /></div>
          <form className="ops-live-order-form" onSubmit={submitNewOrder}>
            <label>Menu item<select required value={selectedItemId} onChange={event => setSelectedItemId(event.target.value)}>{products.filter(item => !item.archived && item.available !== false).map(item => <option key={item.id} value={item.id}>{item.name} · {invoiceMoney(item.price)}</option>)}</select></label>
            <label>Quantity<input required type="number" min={1} max={20} value={quantity} onChange={event => setQuantity(Number(event.target.value))} /></label>
            <label>Order source<select value={source} onChange={event => setSource(event.target.value as typeof source)}><option value="counter">Counter</option><option value="whatsapp">WhatsApp</option><option value="delivery">Delivery</option></select></label>
            <label>Customer name <span>(optional)</span><input maxLength={60} value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Guest" /></label>
            <label>Fulfillment<select value={orderType} onChange={event => setOrderType(event.target.value as typeof orderType)}><option value="pickup">Pickup</option><option value="dine_in">Dine-in</option></select></label>
            {orderType === 'dine_in' && <label>Table <span>(optional)</span><input maxLength={40} value={tableInfo} onChange={event => setTableInfo(event.target.value)} placeholder="Table number" /></label>}
            <label className="ops-live-form-wide">Kitchen note <span>(optional)</span><input maxLength={300} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Preparation instructions" /></label>
            <button className="ops-btn ops-btn-primary" type="submit" disabled={creating || !selectedItemId || quantity < 1 || quantity > 20}>{creating ? 'Saving live order…' : 'Add to live queue'}</button>
          </form>
          <p className="ops-live-disclaimer">This records an order for staff workflow only. It does not collect payment or notify a customer.</p>
        </section>
        <section className="ops-panel">
          <div className="ops-panel-head"><div><h3>Cancellation requests</h3><p>Kitchen holds an order until a manager resolves the request.</p></div><span className="ops-column-count">{cancellationRequests.length}</span></div>
          {cancellationRequests.length ? <div className="ops-panel-body">{cancellationRequests.map(order => <article className="ops-cancel-card" key={order.id}>
            <strong>{order.tokenNumber} · Kitchen requested cancellation</strong>
            <p>Reason: {order.cancellationReason || 'Not specified'}</p>
            <div className="ops-order-actions">
              <button className="ops-btn ops-btn-danger" disabled={busyId === order.id} onClick={() => void run(order, () => resolveCancellation(order, true))}>Approve cancellation</button>
              <button className="ops-btn" disabled={busyId === order.id} onClick={() => void run(order, () => resolveCancellation(order, false))}>Deny request</button>
            </div>
          </article>)}</div> : <LoadingOrEmpty loading={loading} empty="No cancellation requests." />}
        </section>
      </div>

      <section className="ops-panel ops-live-board">
        <div className="ops-panel-head"><div><h3>Orders in progress</h3><p>Manager acceptance sends orders to the Kitchen display.</p></div><span className="ops-status ops-status-new">{active.length} active</span></div>
        <div className="ops-board">{columns.map(column => {
          const rows = active.filter(order => column.status.includes(order.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          return <section className="ops-board-column" key={column.title} aria-label={`${column.title} live orders`}>
            <div className="ops-column-head"><span>{column.title}</span><span className="ops-column-count">{rows.length}</span></div>
            {rows.length ? rows.map(order => <LiveOrderCard key={order.id} order={order} now={now} busy={busyId === order.id}
              onStatus={status => void run(order, () => updateStatus(order, status))}
              onPriority={() => void run(order, () => setPriority(order, order.priority === 'high' ? 'normal' : 'high'))}
              onCancel={() => {
                if (window.confirm(`Cancel live order ${order.tokenNumber}?`)) {
                  void run(order, () => updateStatus(order, 'CANCELLED', { reason: 'Manager cancelled this order' }));
                }
              }} />) : <div className="ops-empty">No live orders</div>}
          </section>;
        })}</div>
      </section>

      <section className="ops-panel">
        <div className="ops-panel-head"><div><h3>Live order history</h3><p>Completed and cancelled database records.</p></div></div>
        <div className="ops-list">{orders.filter(order => ['COMPLETED', 'CANCELLED'].includes(order.status)).length
          ? orders.filter(order => ['COMPLETED', 'CANCELLED'].includes(order.status)).map(order => <div className="ops-list-row" key={order.id}>
            <div><strong>{order.tokenNumber}</strong><small>{order.items.map(line => `${line.quantity}× ${line.name}`).join(', ')}</small></div>
            <span>{sourceName(order.source)}</span><OrderStatusPill status={order.status} />
            <span>{timeLabel(order.updatedAt)} · {order.cancellationReason || '—'}</span>
          </div>) : <LoadingOrEmpty loading={loading} empty="No completed or cancelled live orders yet." />}</div>
      </section>
      <p className="ops-live-footer">LIVE OPERATIONS · This queue is separate from illustrative browser-demo orders and the demo reset function.</p>
    </main>
  </StaffFrame>;
}

export function LiveKitchenPage() {
  const { orders, loading, error, refresh, updateStatus } = useLiveOrders('kitchen');
  const [now, setNow] = useState(Date.now());
  const [busyId, setBusyId] = useState('');
  const [cancelOrder, setCancelOrder] = useState<LiveOrder | null>(null);
  const [reason, setReason] = useState('Item unavailable');
  const [view, setView] = useState<'queue' | 'history'>('queue');
  const activeOrders = orders.filter(order => ['ACCEPTED', 'PREPARING', 'READY'].includes(order.status));
  const history = orders.filter(order => ['COMPLETED', 'CANCELLED'].includes(order.status)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const columns: Array<{ title: string; status: OrderStatus }> = [
    { title: 'ACCEPTED', status: 'ACCEPTED' },
    { title: 'PREPARING', status: 'PREPARING' },
    { title: 'READY', status: 'READY' },
  ];

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function run(order: LiveOrder, action: () => Promise<unknown>): Promise<boolean> {
    setBusyId(order.id);
    try { await action(); return true; } catch { return false; /* the queue displays the server's error */ }
    finally { setBusyId(''); }
  }

  return <StaffFrame role="kitchen">
    <main className="ops-main ops-live-main">
      <div className="ops-page-heading">
        <div><h2>Kitchen display</h2><p>Manager-accepted live orders appear here across signed-in devices.</p></div>
        <button className="ops-btn" onClick={() => void refresh()}>Refresh orders</button>
      </div>
      <div className="ops-live-kitchen-stats">
        <div><span>Kitchen queue</span><strong>{activeOrders.length}</strong></div>
        <div><span>Accepted</span><strong>{orders.filter(order => order.status === 'ACCEPTED').length}</strong></div>
        <div><span>Preparing</span><strong>{orders.filter(order => order.status === 'PREPARING').length}</strong></div>
        <div><span>Ready</span><strong>{orders.filter(order => order.status === 'READY').length}</strong></div>
      </div>
      {error && <div className="ops-live-error" role="alert"><span>{error}</span><button className="ops-btn" onClick={() => void refresh()}>Try again</button></div>}
      <div className="ops-live-tabs" role="group" aria-label="Kitchen live orders view">
        <button className={view === 'queue' ? 'is-current' : ''} aria-pressed={view === 'queue'} onClick={() => setView('queue')}>Live queue</button>
        <button className={view === 'history' ? 'is-current' : ''} aria-pressed={view === 'history'} onClick={() => setView('history')}>History ({history.length})</button>
      </div>
      {view === 'queue' ? <div className="ops-live-kitchen-board">{columns.map(column => {
        const rows = orders.filter(order => order.status === column.status).sort((a, b) =>
          a.priority === b.priority ? a.createdAt.localeCompare(b.createdAt) : a.priority === 'high' ? -1 : 1);
        return <section className="ops-panel" key={column.status}>
          <div className="ops-panel-head"><h3>{column.title}</h3><span className="ops-column-count">{rows.length}</span></div>
          <div className="ops-live-kitchen-cards">{rows.length ? rows.map(order => <article className={`kds-card ${order.priority === 'high' ? 'is-priority' : ''}`} key={order.id}>
            <div className="kds-card-top"><strong className="kds-token">{order.tokenNumber}</strong><OrderAge order={order} now={now} /></div>
            <div className="kds-card-meta"><OrderStatusPill status={order.status} /><span className="kds-source">{sourceName(order.source)}</span>{order.priority === 'high' && <span className="ops-high-priority">Priority</span>}</div>
            <OrderLines order={order} large />
            {order.items.some(item => item.notes) && <span className="kds-note">CHECK ITEM NOTES ABOVE</span>}
            {order.notes && <div className="kds-order-note"><strong>ORDER NOTE</strong><span>{order.notes}</span></div>}
            <div className="ops-live-order-meta"><span>{order.orderType === 'dine_in' ? `Dine-in${order.tableInfo ? ` · ${order.tableInfo}` : ''}` : 'Pickup'}</span><time dateTime={order.createdAt}>{timeLabel(order.createdAt)}</time></div>
            <div className="kds-card-actions">
              {order.status === 'ACCEPTED' && <button className="ops-btn ops-btn-primary" disabled={busyId === order.id} onClick={() => void run(order, () => updateStatus(order, 'PREPARING'))}>Start preparation</button>}
              {order.status === 'PREPARING' && <button className="ops-btn ops-btn-primary" disabled={busyId === order.id} onClick={() => void run(order, () => updateStatus(order, 'READY'))}>Mark ready</button>}
              {order.status === 'READY' && <span className="kds-awaiting">Awaiting manager completion</span>}
            </div>
            {order.status !== 'READY' && <button className="kds-cancel-request" disabled={busyId === order.id} onClick={() => { setCancelOrder(order); setReason('Item unavailable'); }}>Request cancellation</button>}
          </article>) : <LoadingOrEmpty loading={loading} empty={`No orders in ${column.title.toLowerCase()}.`} />}</div>
        </section>;
      })}</div> : <section className="ops-panel"><div className="ops-panel-head"><div><h3>Completed and cancelled live orders</h3><p>Historical records shared from the staff order database.</p></div></div>
        <div className="ops-list">{history.length ? history.map(order => <div className="ops-list-row" key={order.id}>
          <div><strong>{order.tokenNumber}</strong><small>{order.items.map(line => `${line.quantity}× ${line.name}`).join(', ')}</small></div>
          <span>{timeLabel(order.updatedAt)} · {sourceName(order.source)}</span><OrderStatusPill status={order.status} /><span>{order.cancellationReason || '—'}</span>
        </div>) : <LoadingOrEmpty loading={loading} empty="No completed or cancelled live orders yet." />}</div>
      </section>}
      <p className="ops-live-footer">LIVE KITCHEN · Updates are saved in the database and refreshed on this device every few seconds.</p>
      {cancelOrder && <div className="ops-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setCancelOrder(null); }}>
        <section className="ops-confirm" role="dialog" aria-modal="true" aria-labelledby="live-kitchen-cancel-title">
          <h2 id="live-kitchen-cancel-title">Request cancellation</h2>
          <p>Order {cancelOrder.tokenNumber} will be held until a manager approves or denies this request.</p>
          <label htmlFor="live-kitchen-cancel-reason">Reason</label>
          <select id="live-kitchen-cancel-reason" value={reason} onChange={event => setReason(event.target.value)}>
            {['Item unavailable', 'Equipment issue', 'Duplicate order', 'Unable to fulfill', 'Other'].map(item => <option key={item}>{item}</option>)}
          </select>
          <div className="ops-confirm-actions">
            <button className="ops-btn" onClick={() => setCancelOrder(null)}>Keep order</button>
            <button className="ops-btn ops-btn-danger" disabled={busyId === cancelOrder.id} onClick={() => {
              const target = cancelOrder;
              void run(target, () => updateStatus(target, 'CANCEL_REQUESTED', { reason })).then(saved => {
                if (saved) setCancelOrder(null);
              });
            }}>Send to manager</button>
          </div>
        </section>
      </div>}
    </main>
  </StaffFrame>;
}
