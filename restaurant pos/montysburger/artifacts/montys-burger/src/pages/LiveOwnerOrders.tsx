import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { api } from '../catalog-types';
import type { DemoOrder } from '../operations';
import { invoiceMoney } from '../invoices';
import { OrderStatusPill, sourceName, timeLabel } from '../operations-ui';
import '../operations.css';

type Report = { orders: DemoOrder[]; completedCount: number; completedOrderValue: number };

export default function LiveOwnerOrders() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try { setReport(await api<Report>('/api/owner/live-orders', { cache: 'no-store' })); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Live order report could not be loaded.'); }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 5000);
    return () => window.clearInterval(timer);
  }, [refresh]);
  return <div className="ops-app ops-live-app">
    <header className="ops-topbar ops-live-topbar">
      <Link className="ops-brand" to="/owner"><span className="ops-brand-mark">M</span><span>MONTY'S<small>OWNER REPORT</small></span></Link>
      <div className="ops-top-title"><span>LIVE WEBSITE ORDERS</span><h1>Owner report</h1></div>
      <nav className="ops-live-nav" aria-label="Owner workspaces"><Link to="/owner">Menu manager</Link><Link className="is-current" to="/owner-live-orders">Live orders</Link></nav>
    </header>
    <main className="ops-main ops-live-main">
      <div className="ops-page-heading"><div><h2>Website order history</h2><p>PostgreSQL-backed live orders. Demo orders, inventory, COGS, and invoices are not included.</p></div><button className="ops-btn" onClick={() => void refresh()}><RefreshCw size={15} /> Refresh</button></div>
      {error && <div className="ops-live-error" role="alert">{error}</div>}
      <div className="ops-kpis ops-live-kpis">
        <div className="ops-kpi"><div className="ops-kpi-label">Completed website orders</div><strong>{report?.completedCount ?? '—'}</strong></div>
        <div className="ops-kpi"><div className="ops-kpi-label">Completed order value</div><strong>{report ? invoiceMoney(report.completedOrderValue) : '—'}</strong><small>Payment is not recorded here</small></div>
        <div className="ops-kpi"><div className="ops-kpi-label">All live website orders</div><strong>{report?.orders.length ?? '—'}</strong></div>
      </div>
      <section className="ops-panel">
        <div className="ops-panel-head"><div><h3>Live order history</h3><p>Updates from the shared operations database.</p></div></div>
        <div className="ops-list">{report?.orders.length ? report.orders.map(order => <article className="ops-list-row" key={order.id}>
          <div><strong>{order.tokenNumber}</strong><small>{order.items.map(item => `${item.quantity}× ${item.name}`).join(', ')}</small></div>
          <span>{sourceName(order.source)}</span><OrderStatusPill status={order.status} />
          <strong>{invoiceMoney(order.total)}</strong><time dateTime={order.createdAt}>{timeLabel(order.createdAt)}</time>
        </article>) : <div className="ops-empty">{report ? 'No live website orders yet.' : 'Loading live orders…'}</div>}</div>
      </section>
      <Link className="ops-btn" to="/owner"><ArrowLeft size={15} /> Back to menu manager</Link>
    </main>
  </div>;
}
