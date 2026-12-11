import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChefHat, Clock3, ListChecks, Volume2, VolumeX } from 'lucide-react';
import {
  operationalMetrics, useOperations, orderAgeMinutes, type CancelReason, type DemoOrder,
} from '../operations';
import {
  DemoOperationsBanner, OrderLines, OrderStatusPill, RoleSwitcher, sourceName, timeLabel,
} from '../operations-ui';
import { KitchenStockReadiness } from '../components/InventoryOperations';
import { LiveKitchenPage } from './StaffOrders';
import '../operations.css';

const reasons: CancelReason[] = [
  'Item unavailable', 'Equipment issue', 'Duplicate order', 'Unable to fulfill', 'Other',
];

function CancellationDialog({ order, onClose, onSubmit }: { order: DemoOrder; onClose: () => void; onSubmit: (reason: CancelReason) => void }) {
  const [reason, setReason] = useState<CancelReason>('Item unavailable');
  const cancelRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = [...(panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), select') || [])];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); if (previous?.isConnected) previous.focus(); };
  }, [onClose]);
  return <div className="ops-dialog-backdrop" onMouseDown={event => { if (event.currentTarget === event.target) onClose(); }}>
    <section className="ops-confirm" role="dialog" aria-modal="true" aria-labelledby="kitchen-cancel-title" ref={panelRef}>
      <h2 id="kitchen-cancel-title">Request cancellation</h2>
      <p>Order {order.tokenNumber} will be held until a manager approves or denies this request. Kitchen cannot cancel orders directly.</p>
      <label htmlFor="kitchen-cancel-reason">Reason</label>
      <select id="kitchen-cancel-reason" value={reason} onChange={event => setReason(event.target.value as CancelReason)}>
        {reasons.map(option => <option key={option}>{option}</option>)}
      </select>
      <div className="ops-confirm-actions"><button className="ops-btn" ref={cancelRef} onClick={onClose}>Keep order</button><button className="ops-btn ops-btn-danger" onClick={() => onSubmit(reason)}>Send to manager</button></div>
    </section>
  </div>;
}

function KitchenCard({
  order, now, target, onStart, onReady, onCancelRequest,
}: {
  order: DemoOrder; now: number; target: number;
  onStart: () => void; onReady: () => void; onCancelRequest: () => void;
}) {
  const age = orderAgeMinutes(order, now);
  const urgency = age >= target ? 'late' : age >= 8 ? 'attention' : 'normal';
  return <article className={`kds-card ${order.priority === 'high' ? 'is-priority' : ''} ${order.status === 'NEW' && age === 0 ? 'is-new-order' : ''}`}>
    <div className="kds-card-top">
      <strong className="kds-token">{order.tokenNumber}</strong>
      <span className={`kds-age kds-age-${urgency}`}><Clock3 size={16} /> {age < 1 ? 'NOW' : `${age} MIN`}</span>
    </div>
    <div className="kds-card-meta"><OrderStatusPill status={order.status} /><span className="kds-source">{sourceName(order.source)}</span>{order.priority === 'high' && <span className="ops-high-priority">Priority</span>}</div>
    <OrderLines order={order} large />
    {order.items.some(item => item.notes) && <span className="kds-note">CHECK ITEM NOTES ABOVE</span>}
    {order.notes && <div className="kds-order-note"><strong>ORDER NOTE</strong><span>{order.notes}</span></div>}
    <div className="kds-card-actions">
      {order.status === 'ACCEPTED' && <button className="ops-btn ops-btn-primary" onClick={onStart}>START PREPARATION <ArrowRight size={16} /></button>}
      {order.status === 'PREPARING' && <button className="ops-btn ops-btn-primary" onClick={onReady}>MARK READY <Check size={16} /></button>}
      {order.status === 'READY' && <span className="kds-awaiting">Awaiting manager completion</span>}
    </div>
    {order.status !== 'READY' && <button className="kds-cancel-request" onClick={onCancelRequest}>Request cancellation</button>}
  </article>;
}

export default function Kitchen({ live = false }: { live?: boolean }) {
  return live ? <LiveKitchenPage /> : <DemoKitchenPage />;
}

function DemoKitchenPage() {
  const { state, setOrderStatus } = useOperations();
  const [now, setNow] = useState(Date.now());
  const [view, setView] = useState<'queue' | 'history' | 'stock'>('queue');
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('montys-kitchen-demo-sound') === 'on');
  const knownStatuses = useRef(new Map(state.orders.map(order => [order.id, order.status])));
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);
  const metrics = operationalMetrics(state, now);
  useEffect(() => {
    const newlyAccepted = state.orders.filter(order => order.status === 'ACCEPTED' && knownStatuses.current.get(order.id) !== 'ACCEPTED');
    state.orders.forEach(order => knownStatuses.current.set(order.id, order.status));
    if (!newlyAccepted.length || !soundEnabled) return;
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(630, context.currentTime);
      gain.gain.setValueAtTime(0.04, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.16);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.16);
      oscillator.onended = () => void context.close();
    } catch { /* optional sound never blocks the order board */ }
  }, [state.orders, soundEnabled]);

  const cancellationTarget = state.orders.find(order => order.id === cancelOrderId);
  const pending = state.orders.filter(order => order.status === 'CANCEL_REQUESTED');
  const awaitingManager = state.orders.filter(order => order.status === 'PLACED' || order.status === 'NEW');
  const kitchenQueueOrders = state.orders.filter(order => ['ACCEPTED', 'PREPARING', 'READY'].includes(order.status));
  const kitchenItems = new Map<string, { name: string; quantity: number }>();
  state.orders.filter(order => ['ACCEPTED', 'PREPARING'].includes(order.status)).forEach(order => order.items.forEach(line => {
    const current = kitchenItems.get(line.menuItemId);
    kitchenItems.set(line.menuItemId, { name: line.name, quantity: (current?.quantity ?? 0) + line.quantity });
  }));
  const history = state.orders.filter(order => order.status === 'COMPLETED' || order.status === 'CANCELLED')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const columns = [
    { label: 'ACCEPTED', statuses: ['ACCEPTED'] },
    { label: 'PREPARING', statuses: ['PREPARING'] },
    { label: 'READY', statuses: ['READY'] },
  ];

  return <div className="ops-app ops-kds">
    <DemoOperationsBanner />
    <header className="kds-header">
      <div className="kds-header-top">
         <Link className="kds-brand" to="/?demo=1" aria-label="Monty's customer site"><span className="ops-brand-mark">M</span><span><strong>MONTY'S KITCHEN</strong><small>PREPARATION BOARD / DEMO</small></span></Link>
        <time className="kds-time" dateTime={new Date(now).toISOString()}>{new Date(now).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</time>
        <RoleSwitcher current="kitchen" />
      </div>
      <div className="kds-stats">
        <div className="kds-stat"><span>Kitchen queue</span><strong>{kitchenQueueOrders.length}</strong></div>
        <div className="kds-stat"><span>Awaiting Manager</span><strong>{awaitingManager.length}</strong></div>
        <div className="kds-stat"><span>Average prep time</span><strong>{metrics.averagePrepMinutes}m</strong></div>
        <div className="kds-stat"><span>Kitchen load</span><strong className="kds-load">{metrics.load}</strong></div>
        <div className="kds-stat"><span>Preparation target</span><strong>{state.prepTargetMinutes}m</strong></div>
      </div>
    </header>
    <div className="kds-controls">
      <div className="ops-history-tab" role="group" aria-label="Kitchen view"><button className={view === 'queue' ? 'active' : ''} aria-pressed={view === 'queue'} onClick={() => setView('queue')}>Live queue</button><button className={view === 'stock' ? 'active' : ''} aria-pressed={view === 'stock'} onClick={() => setView('stock')}>Stock readiness</button><button className={view === 'history' ? 'active' : ''} aria-pressed={view === 'history'} onClick={() => setView('history')}>History ({history.length})</button></div>
      <div className="kds-controls-right"><span className="kds-connection"><span className="kds-connection-dot" />Synced in this browser</span><button className="kds-sound-toggle" aria-pressed={soundEnabled} onClick={() => { const enabled = !soundEnabled; setSoundEnabled(enabled); localStorage.setItem('montys-kitchen-demo-sound', enabled ? 'on' : 'off'); }}>{soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />} Sound {soundEnabled ? 'on' : 'off'}</button></div>
    </div>
    {view === 'queue' ? <>
      {pending.length > 0 && <section className="kds-pending"><strong>{pending.length} cancellation request{pending.length === 1 ? '' : 's'} awaiting manager</strong><span>{pending.map(order => `${order.tokenNumber} · ${order.cancellationReason}`).join('  |  ')}</span></section>}
      <div className="kds-board">
        {columns.map(column => {
          const orders = state.orders.filter(order => column.statuses.includes(order.status))
            .sort((a, b) => (a.priority === b.priority ? a.createdAt.localeCompare(b.createdAt) : a.priority === 'high' ? -1 : 1));
          return <section className="kds-column" aria-label={`${column.label} orders`} key={column.label}>
            <div className="kds-column-head"><span>{column.label}</span><span>{orders.length}</span></div>
            <div className="kds-cards">{orders.length ? orders.map(order => <KitchenCard key={order.id} order={order} now={now} target={state.prepTargetMinutes}
              onStart={() => setOrderStatus(order.id, 'PREPARING')}
              onReady={() => setOrderStatus(order.id, 'READY')}
              onCancelRequest={() => setCancelOrderId(order.id)} />) : <div className="kds-empty">No orders in {column.label.toLowerCase()}.</div>}</div>
          </section>;
        })}
      </div>
      <div className="kds-queue">
         <section className="ops-panel"><div className="ops-panel-head"><div><h3>Items in kitchen queue</h3><p>Accepted and currently preparing orders.</p></div><ListChecks size={17} /></div><div className="kds-queue-list">{kitchenItems.size ? [...kitchenItems.values()].sort((a, b) => b.quantity - a.quantity).map(item => <div className="kds-queue-line" key={item.name}><span>{item.name}</span><strong>{item.quantity}</strong></div>) : <div className="ops-empty">Kitchen queue is empty</div>}</div></section>
        <section className="ops-panel"><div className="ops-panel-head"><h3>Shift note</h3><ChefHat size={17} /></div><div className="ops-panel-body"><p className="kds-shift-note">Only illustrative orders appear here. Press START, then MARK READY. A manager completes pickup or handles cancellation requests.</p><div className="ops-target-note">Orders become late after {state.prepTargetMinutes} minutes.</div></div></section>
      </div>
     </> : view === 'stock' ? <KitchenStockReadiness /> : <div className="kds-history ops-panel"><div className="ops-panel-head"><div><h3>Completed and cancelled</h3><p>Previous demo orders only. Active orders stay in the live queue.</p></div></div><div className="ops-list">{history.length ? history.map(order => <div className="ops-list-row" key={order.id}><div><strong>{order.tokenNumber}</strong><small>{order.items.map(line => `${line.quantity}× ${line.name}`).join(', ')}</small></div><span>{timeLabel(order.updatedAt)} · {sourceName(order.source)}</span><OrderStatusPill status={order.status} /><span>{order.cancellationReason || '—'}</span></div>) : <div className="ops-empty">No completed demo orders yet.</div>}</div></div>}
       <footer className="kds-footer">DEMO OPERATIONS · Website demo orders enter this local queue only after Manager acceptance. No POS, live KDS, payment or real customer notification is connected.</footer>
    {cancellationTarget && <CancellationDialog order={cancellationTarget} onClose={() => setCancelOrderId(null)} onSubmit={reason => { setOrderStatus(cancellationTarget.id, 'CANCEL_REQUESTED', reason); setCancelOrderId(null); }} />}
  </div>;
}