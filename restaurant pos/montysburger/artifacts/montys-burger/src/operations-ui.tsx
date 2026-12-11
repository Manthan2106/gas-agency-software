import { Link, useLocation } from 'react-router-dom';
import { Activity, ChefHat, CircleDot, Clock3, Store } from 'lucide-react';
import type { DemoOrder, OrderStatus } from './operations';

export function RoleSwitcher({ current }: { current: 'customer' | 'owner' | 'manager' | 'kitchen' }) {
  const { search } = useLocation();
  if (current === 'customer' && new URLSearchParams(search).get('demo') !== '1') return null;
  const roles = [
    ['customer', 'Customer', '/?demo=1'],
    ['manager', 'Manager', '/manager-demo?demo=1'],
    ['kitchen', 'Kitchen', '/kitchen-demo?demo=1'],
    ['owner', 'Owner', '/owner-demo?demo=1'],
  ] as const;
  return <nav className="ops-role-switcher" aria-label="Demo role switcher">
    <span>DEMO VIEW</span>
    {roles.map(([id, label, href]) => <Link key={id} to={href} className={`${current === id ? 'is-current' : ''} ${id === 'customer' ? 'ops-role-customer' : ''}`} aria-current={current === id ? 'page' : undefined}>{label}</Link>)}
  </nav>;
}

export function DemoOperationsBanner() {
  return <div className="ops-demo-banner" role="status">
    <span className="ops-demo-mark"><Store size={16} /></span>
    <strong>DEMO OPERATIONS</strong>
    <span>Illustrative orders for prototype demonstration. Not live Monty's orders.</span>
    <span className="ops-demo-live"><CircleDot size={12} /> Local demo state</span>
  </div>;
}

export function OperationsHeader({ title, subtitle, role }: { title: string; subtitle: string; role: 'manager' | 'kitchen' }) {
  const { search } = useLocation();
  const demoSuffix = new URLSearchParams(search).get('demo') === '1' ? '?demo=1' : '';
  return <>
    <DemoOperationsBanner />
    <header className="ops-topbar">
      <Link className="ops-brand" to={`/${demoSuffix}`} aria-label="Monty's customer site"><span className="ops-brand-mark">M</span><span>MONTY'S<small>{role === 'manager' ? 'MANAGER DESK' : 'KITCHEN DISPLAY'}</small></span></Link>
      <div className="ops-top-title"><span>{subtitle}</span><h1>{title}</h1></div>
      <RoleSwitcher current={role} />
    </header>
  </>;
}

export const statusName = (status: OrderStatus) => status.replaceAll('_', ' ');
export const sourceName = (source: DemoOrder['source']) => ({
  counter: 'Counter', whatsapp: 'WhatsApp', whatsapp_demo: 'WhatsApp demo', website: 'Website', demo_web: 'Demo website', delivery: 'Delivery',
}[source]);
export const orderAgeLabel = (createdAt: string, now = Date.now()) => {
  const minutes = Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60_000));
  return minutes < 1 ? 'Now' : `${minutes}m`;
};
export const timeLabel = (timestamp: string) => new Date(timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return <span className={`ops-status ops-status-${status.toLowerCase()}`}><i aria-hidden="true" />{statusName(status)}</span>;
}

export function OrderLines({ order, large = false }: { order: DemoOrder; large?: boolean }) {
  return <ul className={`ops-order-lines ${large ? 'is-large' : ''}`}>
    {order.items.map(line => <li key={line.menuItemId}><span>{line.quantity} × {line.name}</span>{line.notes && <small>{line.notes}</small>}</li>)}
  </ul>;
}

export function OrderAge({ order, now, target = 10 }: { order: DemoOrder; now: number; target?: number }) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(order.createdAt)) / 60_000));
  const tone = minutes >= target ? 'late' : minutes >= 8 ? 'attention' : 'normal';
  return <span className={`ops-age ops-age-${tone}`}><Clock3 size={14} />{minutes < 1 ? 'NOW' : `${minutes} MIN`}</span>;
}

export function RoleMark({ role }: { role: 'manager' | 'kitchen' }) {
  return <span className="ops-role-mark" aria-hidden="true">{role === 'kitchen' ? <ChefHat size={16} /> : <Activity size={16} />}</span>;
}