import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { analyzeTraffic, type TrafficDay } from '../../dashboard-analysis';
import './owner-graphs.css';

const colors = { traffic: '#61A9BD', menu: '#1F74AD', ai: '#E98E2E', handoffs: '#DD83C9' };
const number = (value: number) => new Intl.NumberFormat('en-IN').format(value);
const date = (value: number | string) => new Date(typeof value === 'string' ? `${value}T12:00:00+05:30` : value)
  .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

function useChartMotion() {
  const [enabled, setEnabled] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(!media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return enabled;
}

function Heading({ title, note }: { title: string; note: string }) {
  return <div className="dash-panel-heading"><div><h2>{title}</h2><p>{note}</p></div><span className="dash-demo-badge">DEMO DATA</span></div>;
}

export function OwnerTrafficCharts({ days }: { days: TrafficDay[] }) {
  const analysis = useMemo(() => analyzeTraffic(days), [days]);
  const gradient = `traffic-${useId().replaceAll(':', '')}`;
  const animate = useChartMotion();
  const period = days.length ? `${date(days[0].date)} – ${date(days[days.length - 1].date)}` : 'No daily sample';
  if (!days.length) return <section className="dash-panel"><Heading title="Traffic graph analysis" note="Daily synthetic fixture" /><p>No daily sample is available for this period.</p></section>;
  return <div className="owner-graphs" data-testid="traffic-graph-analysis">
    <div className="owner-graph-insights">
      <article><span>Sessions in the daily sample</span><strong>{number(analysis.totals.sessions)}</strong><small>{days.length} days · {period}</small></article>
      <article><span>Peak traffic day</span><strong>{analysis.peakDay ? date(analysis.peakDay.date) : '—'}</strong><small>{number(analysis.peakDay?.sessions ?? 0)} sessions in the daily sample</small></article>
      <article><span>Handoff-to-session ratio</span><strong>{analysis.handoffRate === null ? '—' : `${analysis.handoffRate.toFixed(1)}%`}</strong><small>{number(analysis.totals.handoffs)} handoffs · not confirmed orders</small></article>
    </div>
    <div className="dash-two-col">
      <section className="dash-panel">
        <Heading title="Sessions over time" note={`${period} · daily synthetic counts`} />
        <div className="dash-chart owner-graph-chart" role="img" aria-label={`Daily sessions chart: ${analysis.totals.sessions} sessions over ${days.length} sample days`}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={analysis.series} margin={{ top: 12, right: 12, left: -16, bottom: 0 }} accessibilityLayer>
              <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={colors.traffic} stopOpacity={0.3} /><stop offset="100%" stopColor={colors.traffic} stopOpacity={0.03} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="#ece8e1" />
              <XAxis dataKey="timestamp" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={date} tickCount={4} minTickGap={24} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 'auto']} allowDecimals={false} tickLine={false} axisLine={false} width={42} />
              <Tooltip labelFormatter={value => date(Number(value))} formatter={value => [number(Number(value)), 'Sessions']} />
              <Area type="linear" dataKey="sessions" name="Sessions" stroke={colors.traffic} strokeWidth={2.5} fill={`url(#${gradient})`} isAnimationActive={animate} animationDuration={450} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className="owner-graph-caption">Counts are summed from the selected daily sample, not real customer analytics.</p>
      </section>
      <section className="dash-panel">
        <Heading title="Menu, AI and WhatsApp engagement" note={`${period} · interactions per sample day`} />
        <div className="dash-chart owner-graph-chart" role="img" aria-label="Daily menu views, AI opens and WhatsApp handoff trends">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart data={analysis.series} margin={{ top: 12, right: 12, left: -16, bottom: 0 }} accessibilityLayer>
              <CartesianGrid vertical={false} stroke="#ece8e1" />
              <XAxis dataKey="timestamp" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={date} tickCount={4} minTickGap={24} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 'auto']} allowDecimals={false} tickLine={false} axisLine={false} width={42} />
              <Tooltip labelFormatter={value => date(Number(value))} formatter={value => number(Number(value))} />
              <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
              <Line type="linear" dataKey="menuViews" name="Menu views" stroke={colors.menu} strokeWidth={2} dot={days.length < 10} isAnimationActive={animate} animationDuration={450} />
              <Line type="linear" dataKey="aiOpens" name="AI opens" stroke={colors.ai} strokeWidth={2} dot={days.length < 10} isAnimationActive={animate} animationDuration={450} />
              <Line type="linear" dataKey="handoffs" name="Handoffs" stroke={colors.handoffs} strokeWidth={2} dot={days.length < 10} isAnimationActive={animate} animationDuration={450} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="owner-graph-caption">{number(analysis.totals.menuViews)} menu views · {number(analysis.totals.aiOpens)} AI opens · {number(analysis.totals.handoffs)} handoffs. These are distinct interactions, not a sequential funnel.</p>
      </section>
    </div>
    <details className="owner-graph-data">
      <summary>View the daily chart data</summary>
      <div className="dash-table-wrap"><table className="dash-table"><caption>Daily synthetic sample · {period}</caption><thead><tr><th>Date</th><th>Sessions</th><th>Menu views</th><th>AI opens</th><th>Handoffs</th></tr></thead>
        <tbody>{days.map(day => <tr key={day.date}><td>{date(day.date)}</td><td>{day.sessions}</td><td>{day.menuViews}</td><td>{day.aiOpens}</td><td>{day.handoffs}</td></tr>)}</tbody>
      </table></div>
    </details>
  </div>;
}

type Product = { menuItemId: string; name: string; units: number; orderCount: number; demoValue: number };

export function OwnerOrderCharts({ statuses, products }: { statuses: { status: string; count: number }[]; products: Product[] }) {
  const animate = useChartMotion();
  const orderCount = statuses.reduce((sum, item) => sum + item.count, 0);
  const ranked = [...products].sort((a, b) => b.units - a.units);
  return <div className="dash-two-col" data-testid="website-order-graphs">
    <section className="dash-panel">
      <Heading title="Website demo order status" note="Shared browser-local state · separate from the traffic fixtures" />
      {orderCount ? <>
        <div className="dash-chart owner-graph-status" role="img" aria-label={`${orderCount} website demo orders grouped by current status`}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={statuses} layout="vertical" margin={{ top: 4, right: 25, left: 0, bottom: 0 }} accessibilityLayer>
            <CartesianGrid horizontal={false} stroke="#ece8e1" /><XAxis type="number" domain={[0, 'auto']} allowDecimals={false} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="status" width={112} tickLine={false} axisLine={false} />
            <Tooltip formatter={value => [number(Number(value)), 'Demo orders']} />
            <Bar dataKey="count" name="Demo orders" fill={colors.traffic} radius={[0, 4, 4, 0]} isAnimationActive={animate} animationDuration={450} />
          </BarChart></ResponsiveContainer>
        </div>
        <p className="owner-graph-caption">{number(orderCount)} local website demo orders. Statuses are mutually exclusive, not a funnel or confirmed restaurant orders.</p>
      </> : <div className="owner-graph-empty"><strong>No website demo orders yet</strong><p>The status graph fills as demo orders move through Manager and Kitchen.</p><Link to="/menu">Try the demo menu →</Link></div>}
      {orderCount > 0 && <details className="owner-graph-data"><summary>View status counts</summary><ul>{statuses.map(row => <li key={row.status}>{row.status}: {row.count}</li>)}</ul></details>}
    </section>
    <section className="dash-panel">
      <Heading title="Completed demo product units" note="Ranked by units in completed website demo orders" />
      {ranked.length ? <>
        <div className="dash-chart owner-graph-products" style={{ height: Math.max(240, ranked.length * 38 + 40) }} role="img" aria-label="Product ranking by units in completed website demo orders">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={ranked} layout="vertical" margin={{ top: 4, right: 20, left: 0, bottom: 0 }} accessibilityLayer>
            <CartesianGrid horizontal={false} stroke="#ece8e1" /><XAxis type="number" domain={[0, 'auto']} allowDecimals={false} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={126} tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
            <Tooltip formatter={value => [number(Number(value)), 'Demo units']} />
            <Bar dataKey="units" name="Demo units" fill={colors.traffic} radius={[0, 4, 4, 0]} isAnimationActive={animate} animationDuration={450} />
          </BarChart></ResponsiveContainer>
        </div>
        <p className="owner-graph-caption">{number(ranked.reduce((sum, row) => sum + row.units, 0))} completed demo units. No payment or sales revenue is implied.</p>
        <details className="owner-graph-data"><summary>View product units</summary><ul>{ranked.map(row => <li key={row.menuItemId}>{row.name}: {row.units} units across {row.orderCount} completed demo orders</li>)}</ul></details>
      </> : <div className="owner-graph-empty"><strong>No completed product units yet</strong><p>Complete a website demo order to populate this graph. No sample sales have been added.</p></div>}
    </section>
  </div>;
}