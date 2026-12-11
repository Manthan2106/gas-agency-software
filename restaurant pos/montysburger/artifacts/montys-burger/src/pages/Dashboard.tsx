import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, BarChart3, Bot, CalendarDays, Check, CircleDollarSign,
  ChevronDown, ChevronRight, CircleHelp, Clock3, FileText, Gauge, MapPin, MessageCircle,
  Package, RefreshCw, Settings2, ShoppingBag, Smartphone, Sparkles, Store, X,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useAnalytics, type EventRecord } from '../analytics';
import { demoLabel, menuItems, price } from '../data';
import { useOperations, websiteOrderInsights, websiteOrderMetrics, type OperationsEvent } from '../operations';
import { financeMetrics, financePeriodBounds } from '../finance';
import { RoleSwitcher } from '../operations-ui';
import '../operations.css';
import './dashboard.css';
import { analyzeTraffic, analyzeWebsiteStatuses } from '../dashboard-analysis';
import { OwnerOrderCharts, OwnerTrafficCharts } from '../components/dashboard/OwnerGraphAnalysis';
import { FinanceInventory } from '../components/dashboard/FinanceInventory';
import { InvoiceHistoryTable } from '../components/invoices/InvoiceHistoryTable';
import { InvoicePreviewDialog } from '../components/invoices/InvoicePreviewDialog';
import { InvoiceSettingsForm } from '../components/invoices/InvoiceSettingsForm';
import { downloadInvoicePdf } from '../invoice-pdf';
import { useCapabilities } from '../platform/capabilities';
import type { FeatureKey, ModuleKey } from '../platform/feature-registry';
import '../styles/owner-ods.css';

type Daily = { date: string; sessions: number; menuViews: number; aiOpens: number; handoffs: number };
type ProductStat = { productId: string; productName: string; views: number; aiRecommendations: number; whatsappHandoffs: number };
type DemoAnalytics = {
  totals: { sessions: number; menuViews: number; productViews: number; aiOpens: number; aiQueries: number; aiRecommendationClicks: number; whatsappClicks: number; whatsappHandoffs: number; orderIntents: number; conversionRate: number; aiAnswerRate: number; recommendationCTR: number; aiToWhatsappRate: number };
  dailySessions: Daily[];
  productViews: ProductStat[];
  aiIntentDistribution: { intent: string; count: number; pct: number }[];
  unknownQueries: { query: string; count: number; businessSignal: string }[];
  topPreferenceKeywords: { keyword: string; count: number }[];
  priceRangeRequests: { range: string; count: number; pct: number }[];
  conversionFunnel: { stage: string; count: number; pct: number }[];
  whatsappSourceBreakdown: { source: string; count: number; pct: number }[];
  sessionSourceBreakdown: { source: string; count: number; pct: number; handoffs: number; convRate: number }[];
  peakHours: { hour: string; handoffs: number }[];
  generatedInsights: string[];
};
type Conversation = {
  id: string; sessionId: string; query: string; intent: string; constraints: Record<string, unknown>;
  recommendationIds: string[]; response: string; converted: boolean; wasUnknown?: boolean; timestamp: string;
};
type DemoConversations = { totalConversations: number; conversations: Conversation[] };
type OwnerArea = 'dashboard' | 'management' | 'analysis';

const navigation: { id: string; label: string; icon: typeof Gauge; area: OwnerArea; feature: FeatureKey }[] = [
  { id: 'overview', label: 'Overview', icon: Gauge, area: 'dashboard', feature: 'operations.overview' },
  { id: 'finance', label: 'Finance & Inventory', icon: CircleDollarSign, area: 'management', feature: 'management.inventory' },
  { id: 'completed', label: 'Completed Orders', icon: FileText, area: 'management', feature: 'management.invoices' },
  { id: 'offers', label: 'Offers', icon: ShoppingBag, area: 'management', feature: 'storefront.offers' },
  { id: 'locations', label: 'Locations', icon: MapPin, area: 'management', feature: 'storefront.locations' },
  { id: 'activity', label: 'Activity', icon: Activity, area: 'management', feature: 'analysis.order_metrics' },
  { id: 'settings', label: 'Settings', icon: Settings2, area: 'management', feature: 'operations.live_content' },
  { id: 'analysis', label: 'Graph Analysis', icon: BarChart3, area: 'analysis', feature: 'analysis.web_traffic' },
  { id: 'conversions', label: 'Conversions', icon: BarChart3, area: 'analysis', feature: 'analysis.order_metrics' },
  { id: 'menu', label: 'Menu Performance', icon: Package, area: 'analysis', feature: 'analysis.menu_engagement' },
  { id: 'insights', label: 'AI Insights', icon: Sparkles, area: 'analysis', feature: 'analysis.menu_engagement' },
  { id: 'conversations', label: 'AI Conversations', icon: MessageCircle, area: 'analysis', feature: 'analysis.menu_engagement' },
  { id: 'whatsapp', label: 'WhatsApp', icon: Smartphone, area: 'analysis', feature: 'analysis.order_metrics' },
];
const ownerAreas: { key: OwnerArea; label: string; module: ModuleKey; icon: typeof Gauge; defaultSection: string }[] = [
  { key: 'dashboard', label: 'Dashboard', module: 'operations', icon: Gauge, defaultSection: 'overview' },
  { key: 'management', label: 'Store Management', module: 'store_management', icon: Store, defaultSection: 'finance' },
  { key: 'analysis', label: 'Store Analysis', module: 'store_analysis', icon: BarChart3, defaultSection: 'analysis' },
];
const chartColors = ['#d18b39', '#edb660', '#927250', '#5d7467', '#bb7957', '#7e8b95', '#c2a078'];
const formatNumber = (value: number) => new Intl.NumberFormat('en-IN').format(value);

function DemoBadge() {
  return <span className="dash-demo-badge">DEMO DATA</span>;
}

function PanelHeading({ title, note }: { title: string; note?: string }) {
  return <div className="dash-panel-heading"><div><h2>{title}</h2>{note && <p>{note}</p>}</div><DemoBadge /></div>;
}

function OrderActivityList({ events }: { events: OperationsEvent[] }) {
  if (!events.length) return <div className="dash-activity-empty"><Activity size={20} /><p>No order activity yet. Website demo orders and staff actions will appear here.</p></div>;
  return <ol className="dash-order-activity-list">{events.map(entry => <li key={entry.id}>
    <time dateTime={entry.timestamp}>{new Date(entry.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</time>
    <div><strong>{entry.message}</strong>{entry.details && <small>{entry.details}</small>}</div>
  </li>)}</ol>;
}

function describeEvent(item: EventRecord, productName: (id?: unknown, name?: unknown) => string) {
  const p = item.properties;
  const product = productName(p.productId ?? (Array.isArray(p.productIds) ? p.productIds[0] : undefined), p.productName);
  const descriptions: Record<string, string> = {
    page_view: `Page viewed${item.page ? `: ${item.page.split('/').filter(Boolean).pop() || 'Home'}` : ''}`,
    menu_view: 'Menu viewed',
    menu_category_view: `Menu category viewed: ${String(p.category ?? 'category')}`,
    menu_search: `Menu search: “${String(p.query ?? 'search')}”`,
    menu_filter: `Menu filter used: ${String(p.filterValue ?? p.filterType ?? 'filter')}`,
    menu_item_impression: `Product shown: ${product}`,
    menu_item_view: `Product viewed: ${product}`,
    menu_item_cta: `Product action: ${product}`,
    ai_open: 'AI assistant opened',
    ai_query: `AI query${p.intent ? ` · ${String(p.intent).replaceAll('_', ' ').toLowerCase()}` : ''}`,
    ai_recommendation: `AI recommendation${product !== 'Product' ? `: ${product}` : ''}`,
    ai_recommendation_click: `Recommendation selected: ${product}`,
    ai_unknown_question: 'AI question could not be classified',
    ai_handoff: 'AI handoff initiated',
    whatsapp_click: 'WhatsApp link selected',
    whatsapp_handoff: `WhatsApp handoff${product !== 'Product' ? ` · ${product}` : ''}`,
    order_intent: 'Order intent recorded',
    website_order_placed: `Website demo order placed${p.orderToken ? ` · ${String(p.orderToken)}` : ''}`,
    manager_order_accepted: `Order accepted by Manager${p.orderToken ? ` · ${String(p.orderToken)}` : ''}`,
    kitchen_preparation_started: `Kitchen started preparation${p.orderToken ? ` · ${String(p.orderToken)}` : ''}`,
    kitchen_order_ready: `Order marked ready${p.orderToken ? ` · ${String(p.orderToken)}` : ''}`,
    manager_order_completed: `Order completed${p.orderToken ? ` · ${String(p.orderToken)}` : ''}`,
    manager_order_cancelled: `Order cancelled${p.orderToken ? ` · ${String(p.orderToken)}` : ''}`,
    customer_ready_notification: `Customer tracking page showed ready status${p.orderToken ? ` · ${String(p.orderToken)}` : ''}`,
    offer_view: 'Offer page viewed',
    offer_click: 'Offer action selected',
    location_view: 'Location information viewed',
    directions_click: 'Directions link selected',
    hero_view: 'Homepage hero viewed',
    hero_interaction_complete: 'Homepage interaction completed',
    video_start: 'Video started',
    video_complete: 'Video completed',
  };
  return descriptions[item.event] || item.event.replaceAll('_', ' ').replace(/^\w/, letter => letter.toUpperCase());
}

export default function Dashboard() {
  const { events, sessionId } = useAnalytics();
  const { state, metrics, finance } = useOperations();
  const { isEnabled, isModuleEnabled } = useCapabilities();
  const [area, setArea] = useState<OwnerArea>('dashboard');
  const [section, setSection] = useState('overview');
  const [showLanding, setShowLanding] = useState(true);
  const [range, setRange] = useState<7 | 30>(7);
  const [analytics, setAnalytics] = useState<DemoAnalytics | null>(null);
  const [conversations, setConversations] = useState<DemoConversations | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [autoPrintInvoiceId, setAutoPrintInvoiceId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState(new Date());

  const loadFixtures = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [analyticsResponse, conversationsResponse] = await Promise.all([
        fetch('/assets/demo/demo-analytics.json'),
        fetch('/assets/demo/demo-ai-conversations.json'),
      ]);
      if (!analyticsResponse.ok) throw new Error(`Analytics fixture returned ${analyticsResponse.status}`);
      if (!conversationsResponse.ok) throw new Error(`AI conversations fixture returned ${conversationsResponse.status}`);
      const [analyticsData, conversationsData] = await Promise.all([analyticsResponse.json(), conversationsResponse.json()]);
      if (!Array.isArray(analyticsData.dailySessions) || !analyticsData.totals || !Array.isArray(conversationsData.conversations)) {
        throw new Error('A demo fixture has an unexpected structure.');
      }
      setAnalytics(analyticsData);
      setConversations(conversationsData);
      setRefreshedAt(new Date());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load demo fixtures.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadFixtures(); }, []);
  useEffect(() => {
    if (showLanding) return;
    const selected = navigation.find(item => item.id === section);
    if (selected && isEnabled(selected.feature)) return;
    const next = navigation.find(item => item.area === area && isEnabled(item.feature))
      || navigation.find(item => isEnabled(item.feature));
    if (next) {
      setArea(next.area as OwnerArea);
      setSection(next.id);
    }
  }, [area, section, isEnabled, showLanding]);
  useEffect(() => {
    if (!selectedConversation) return undefined;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedConversation(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedConversation]);

  const menuNames = useMemo(() => new Map(menuItems.map(item => [item.id, item.name])), []);
  const productName = (id?: unknown, suppliedName?: unknown) => {
    if (typeof suppliedName === 'string' && suppliedName.trim()) return suppliedName;
    if (typeof id === 'string') return menuNames.get(id) || id;
    return 'Product';
  };
  const liveEvents = useMemo(() => events.filter(event => event.isDemo && event.page !== '/owner-demo'), [events]);
  const currentSessionEvents = liveEvents;
  const periodDaily = useMemo(() => analytics ? analytics.dailySessions.slice(-range) : [], [analytics, range]);
  const periodTotals = useMemo(() => {
    if (!analytics) return null;
    const { totals: dailyTotals } = analyzeTraffic(periodDaily);
    return { ...dailyTotals, whatsappHandoffs: dailyTotals.handoffs };
  }, [analytics, periodDaily, range]);
  const currentEventCount = (name: string) => currentSessionEvents.filter(event => event.event === name).length;
  const totals = periodTotals;
  const title = showLanding ? 'Your business at a glance' : navigation.find(item => item.id === section)?.label || 'Overview';
  const visibleAreas = ownerAreas.filter(item => isModuleEnabled(item.module)
    && navigation.some(sectionItem => sectionItem.area === item.key && isEnabled(sectionItem.feature)));
  const visibleSections = navigation.filter(item => item.area === area && isEnabled(item.feature));
  const localSection = section === 'finance' || section === 'completed' || section === 'settings';
  const selectedInvoice = state.invoices.find(invoice => invoice.id === invoiceId);
  const activeEvents = [...liveEvents].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const websiteMetrics = websiteOrderMetrics(state);
  const websiteInsights = websiteOrderInsights(state);
  const websiteStatuses = analyzeWebsiteStatuses(state.orders);
  const financeSummary = financeMetrics(finance, financePeriodBounds('30'));

  const goTo = (id: string) => {
    setShowLanding(false);
    setSection(id);
    const item = navigation.find(entry => entry.id === id);
    if (item) setArea(item.area as OwnerArea);
    setMobileNavOpen(false);
  };
  const goToArea = (nextArea: OwnerArea) => {
    const item = ownerAreas.find(entry => entry.key === nextArea);
    if (!item || !isModuleEnabled(item.module) || !navigation.some(entry => entry.area === nextArea && isEnabled(entry.feature))) return;
    setArea(nextArea);
    setSection(item.defaultSection);
    setShowLanding(false);
    setMobileNavOpen(false);
  };
  const openInvoice = (id: string, print = false) => {
    setInvoiceId(id);
    setAutoPrintInvoiceId(print ? id : null);
  };

  const renderOverview = () => {
    if (!analytics || !totals) return null;
    const kpis = [
      { label: 'Sessions', value: totals.sessions, icon: Activity, live: new Set(currentSessionEvents.map(event => event.sessionId)).size },
      { label: 'Menu views', value: totals.menuViews, icon: Store, live: currentEventCount('menu_view') },
      { label: 'AI opens', value: totals.aiOpens, icon: Bot, live: currentEventCount('ai_open') },
      { label: 'WhatsApp handoffs', value: totals.whatsappHandoffs, icon: Smartphone, live: currentEventCount('whatsapp_handoff') },
      { label: 'Handoff rate', value: `${((totals.whatsappHandoffs / Math.max(1, totals.sessions)) * 100).toFixed(1)}%`, icon: Smartphone },
    ];
    return <>
      <div className="dash-kpis">{kpis.map(kpi => <article className="dash-kpi" key={kpi.label}>
        <div className="dash-kpi-top"><span>{kpi.label}</span><kpi.icon size={18} aria-hidden="true" /></div>
        <strong>{typeof kpi.value === 'number' ? formatNumber(kpi.value) : kpi.value}</strong>
        <div className="dash-kpi-bottom"><DemoBadge /></div>
        {'live' in kpi && <p className="dash-live-line"><span className="dash-live-dot" />Live in this browser <b>+{kpi.live}</b></p>}
      </article>)}</div>
      <section className="dash-panel dash-finance-summary">
        <div className="dash-panel-heading">
          <div><h2>Finance &amp; inventory snapshot</h2><p>Completed-order demo values · browser-local; not payment-confirmed</p></div>
          <button type="button" className="dash-finance-link" onClick={() => goTo('finance')}>View Finance &amp; Inventory <ChevronRight size={15} /></button>
        </div>
        <div className="dash-finance-snapshot">{[
          ['Completed-order revenue · 30 days', price(financeSummary.revenue)],
          ['Total invested', price(financeSummary.totalInvested)],
          ['Gross profit', price(financeSummary.grossProfit)],
          ['Estimated operating profit', price(financeSummary.estimatedOperatingProfit)],
          ['Current stock value', price(financeSummary.currentStockValue)],
          ['Low stock items', String(financeSummary.lowStock.length)],
        ].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      </section>
      <OwnerTrafficCharts days={periodDaily} />
      <section className="dash-panel">
        <PanelHeading title="Demo operations now" note="Browser-local illustrative order state · separate from historical analytics above" />
        <div className="dash-stat-strip">{[
          ['Active orders', metrics.activeOrders],
          ['Preparing', metrics.preparingOrders],
          ['Ready', metrics.readyOrders],
          ['Completed', metrics.completedOrders],
          ['Cancellation requests', metrics.cancellationRequests],
          ['Average prep time', `${metrics.averagePrepMinutes}m`],
        ].map(([label, value]) => <div className="dash-stat-card" key={String(label)}><DemoBadge /><span>{label}</span><strong>{value}</strong></div>)}</div>
      </section>
      <section className="dash-panel">
        <PanelHeading title="Website order pipeline" note="Live from shared browser-local orders · not part of fixture revenue" />
        <div className="dash-stat-strip dash-order-stat-strip">{[
          ['Website orders', websiteMetrics.totalOrders],
          ['Awaiting Manager', websiteMetrics.awaitingManager],
          ['Kitchen queue', websiteMetrics.kitchenQueue],
          ['Completed', websiteMetrics.completedOrders],
          ['Completed demo value', price(websiteMetrics.completedValue)],
          ['Units sold (demo)', websiteInsights.completedUnits],
          ['Average order value (demo)', websiteInsights.averageOrderValue === null ? '—' : price(websiteInsights.averageOrderValue)],
          ['Average prep time (website)', websiteInsights.averagePrepMinutes === null ? '—' : `${websiteInsights.averagePrepMinutes}m`],
          ['Average fulfillment time (website)', websiteInsights.averageFulfillmentMinutes === null ? '—' : `${websiteInsights.averageFulfillmentMinutes}m`],
        ].map(([label, value]) => <div className="dash-stat-card" key={String(label)}><DemoBadge /><span>{label}</span><strong>{value}</strong></div>)}</div>
        <p className="dash-order-caveat">Completed demo value uses the menu prices stored with completed demo orders. No payment was made and it is not sales revenue.</p>
      </section>
      <OwnerOrderCharts statuses={websiteStatuses} products={websiteInsights.products} />
      <section className="dash-panel dash-website-products">
        <PanelHeading title="Website order product performance" note="Completed browser-local website orders · demo units and menu value only" />
        {websiteInsights.products.length ? <div className="dash-table-wrap"><table className="dash-table">
          <thead><tr><th>Product</th><th>Units sold</th><th>Completed orders</th><th>Demo value</th></tr></thead>
          <tbody>{websiteInsights.products.map(product => <tr key={product.menuItemId}>
            <td><span className="dash-product-name">{product.name}</span></td>
            <td>{product.units}</td>
            <td>{product.orderCount}</td>
            <td>{price(product.demoValue)}</td>
          </tr>)}</tbody>
        </table></div> : <p className="dash-order-caveat">No completed website demo orders yet. Product metrics will appear after an order is completed.</p>}
      </section>
      <section className="dash-panel">
        <PanelHeading title="Recent order activity" note="Order creation and staff status changes from the shared local operations store" />
        <OrderActivityList events={state.activity.slice(0, 6)} />
      </section>
      <div className="dash-two-col">
        <section className="dash-panel">
          <PanelHeading title="Conversion snapshot" note="Fixture funnel · 30-day baseline" />
          <div className="dash-funnel">{analytics.conversionFunnel.map((stage, index) => <div className="dash-funnel-row" key={stage.stage}>
            <div className="dash-funnel-label"><span>{stage.stage}</span><strong>{formatNumber(stage.count)}</strong></div>
            <div className="dash-funnel-track"><span style={{ width: `${stage.pct}%` }} /></div>
            <small>{stage.pct.toFixed(1)}%</small>
            {index < analytics.conversionFunnel.length - 1 && <span className="dash-funnel-drop">↓ {Math.max(0, stage.count - analytics.conversionFunnel[index + 1].count)} fewer</span>}
          </div>)}</div>
        </section>
        <section className="dash-panel">
          <PanelHeading title="Quick reads" note="Fixture observations, not live conclusions" />
          <ul className="dash-insight-list">{analytics.generatedInsights.slice(0, 4).map((insight, index) => <li key={index}><span className="dash-insight-number">0{index + 1}</span><span>{insight}</span></li>)}</ul>
        </section>
      </div>
      <section className="dash-panel">
        <PanelHeading title="Recent browser activity" note="Events from this browser only" />
        <LiveEventList events={activeEvents.slice(0, 5)} productName={productName} />
      </section>
    </>;
  };

  const renderConversions = () => analytics && <>
    <section className="dash-panel">
      <PanelHeading title="Conversion funnel" note="30-day synthetic fixture · fixed canonical funnel" />
      <div className="dash-funnel dash-funnel-large">{analytics.conversionFunnel.map((stage, index) => <div className="dash-funnel-row" key={stage.stage}>
        <div className="dash-funnel-label"><span>{stage.stage}</span><strong>{formatNumber(stage.count)}</strong></div>
        <div className="dash-funnel-track"><span style={{ width: `${stage.pct}%` }} /></div>
        <small>{stage.pct.toFixed(1)}% of sessions</small>
        {index < analytics.conversionFunnel.length - 1 && <span className="dash-funnel-drop">{((1 - analytics.conversionFunnel[index + 1].count / stage.count) * 100).toFixed(1)}% drop-off</span>}
      </div>)}</div>
    </section>
    <div className="dash-two-col">
      <section className="dash-panel"><PanelHeading title="Handoffs by source" /><div className="dash-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.whatsappSourceBreakdown} layout="vertical" margin={{ left: 12, right: 20 }}>
        <CartesianGrid horizontal={false} stroke="#ece8e1" /><XAxis type="number" hide /><YAxis type="category" dataKey="source" width={120} tickLine={false} axisLine={false} tickFormatter={value => String(value).replaceAll('_', ' ')} /><Tooltip /><Bar dataKey="count" name="Handoffs" radius={[0, 5, 5, 0]}>{analytics.whatsappSourceBreakdown.map((entry, i) => <Cell key={entry.source} fill={chartColors[i % chartColors.length]} />)}</Bar>
      </BarChart></ResponsiveContainer></div></section>
      <section className="dash-panel"><PanelHeading title="Session source" /><div className="dash-table-wrap"><table className="dash-table"><thead><tr><th>Source</th><th>Sessions</th><th>Handoffs</th><th>Rate</th></tr></thead><tbody>{analytics.sessionSourceBreakdown.map(row => <tr key={row.source}><td>{row.source.replaceAll('_', ' ')}</td><td>{row.count}</td><td>{row.handoffs}</td><td>{row.convRate}%</td></tr>)}</tbody></table></div></section>
    </div>
    <section className="dash-panel"><PanelHeading title="Handoff timing" note="Fixture time distribution" /><div className="dash-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.peakHours} margin={{ left: -16, right: 8, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke="#ece8e1" /><XAxis dataKey="hour" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="handoffs" name="Handoffs" fill="#d18b39" radius={[4, 4, 0, 0]} />
    </BarChart></ResponsiveContainer></div></section>
  </>;

  const renderMenu = () => analytics && <>
    <section className="dash-panel"><PanelHeading title="Product performance" note="Fixture detail views and interactions · 30 days" />
      <div className="dash-chart dash-product-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.productViews} layout="vertical" margin={{ left: 4, right: 18 }}>
        <CartesianGrid horizontal={false} stroke="#ece8e1" /><XAxis type="number" tickLine={false} axisLine={false} /><YAxis type="category" dataKey="productName" width={170} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="views" name="Detail views" fill="#d18b39" radius={[0, 5, 5, 0]} />
      </BarChart></ResponsiveContainer></div>
    </section>
    <section className="dash-panel"><PanelHeading title="Performance by product" />
      <div className="dash-table-wrap"><table className="dash-table"><thead><tr><th>Product</th><th>Detail views</th><th>AI recommendations</th><th>WhatsApp handoffs</th><th>View → handoff</th></tr></thead><tbody>{analytics.productViews.map(item => {
        const product = menuItems.find(menuItem => menuItem.id === item.productId);
        return <tr key={item.productId}><td><span className="dash-product-name">{item.productName}</span><small>{product?.category || 'Menu item'}</small></td><td>{item.views}</td><td>{item.aiRecommendations}</td><td>{item.whatsappHandoffs || '—'}</td><td>{item.whatsappHandoffs ? `${((item.whatsappHandoffs / item.views) * 100).toFixed(1)}%` : '—'}</td></tr>;
      })}</tbody></table></div>
    </section>
    <div className="dash-note-card"><CircleHelp size={18} /><p>Product engagement values are illustrative fixture metrics. They are not verified sales or orders.</p></div>
  </>;

  const renderInsights = () => analytics && <>
    <div className="dash-two-col dash-insights-top">
      <section className="dash-panel"><PanelHeading title="AI intent mix" note="Classifications in the fixture" /><div className="dash-chart dash-donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={analytics.aiIntentDistribution} dataKey="count" nameKey="intent" innerRadius={63} outerRadius={103} paddingAngle={2}>
        {analytics.aiIntentDistribution.map((entry, index) => <Cell key={entry.intent} fill={chartColors[index % chartColors.length]} />)}
      </Pie><Tooltip /></PieChart></ResponsiveContainer><div className="dash-donut-center"><strong>{analytics.aiIntentDistribution.reduce((sum, item) => sum + item.count, 0)}</strong><span>classified</span></div></div>
        <div className="dash-legend">{analytics.aiIntentDistribution.map((item, i) => <span key={item.intent}><i style={{ backgroundColor: chartColors[i % chartColors.length] }} />{item.intent.replaceAll('_', ' ').toLowerCase()} <b>{item.pct}%</b></span>)}</div>
      </section>
      <section className="dash-panel"><PanelHeading title="Preference keywords" note="Query themes from synthetic data" /><div className="dash-ranked-list">{analytics.topPreferenceKeywords.slice(0, 7).map((item, index) => <div className="dash-ranked-item" key={item.keyword}><span className="dash-rank">{String(index + 1).padStart(2, '0')}</span><span>{item.keyword}</span><div><i style={{ width: `${(item.count / analytics.topPreferenceKeywords[0].count) * 100}%` }} /></div><b>{item.count}</b></div>)}</div></section>
    </div>
    <div className="dash-two-col">
      <section className="dash-panel"><PanelHeading title="Price ranges requested" /><div className="dash-ranked-list">{analytics.priceRangeRequests.map(item => <div className="dash-ranked-item" key={item.range}><span className="dash-rank"><Check size={14} /></span><span>{item.range}</span><div><i style={{ width: `${item.pct}%` }} /></div><b>{item.pct}%</b></div>)}</div></section>
      <section className="dash-panel"><PanelHeading title="Queries classified as unknown" note="Illustrative query samples only" /><div className="dash-table-wrap"><table className="dash-table"><thead><tr><th>Query</th><th>Fixture count</th></tr></thead><tbody>{analytics.unknownQueries.map(item => <tr key={item.query}><td>{item.query}</td><td>{item.count}</td></tr>)}</tbody></table></div></section>
    </div>
    <div className="dash-stat-strip">{[['AI answer rate', `${analytics.totals.aiAnswerRate}%`], ['Recommendation CTR', `${analytics.totals.recommendationCTR}%`], ['AI → WhatsApp rate', `${analytics.totals.aiToWhatsappRate}%`]].map(([label, value]) => <div key={label} className="dash-stat-card"><DemoBadge /><span>{label}</span><strong>{value}</strong></div>)}</div>
    <p className="dash-caution">AI text and classifications are synthetic examples. Treat all fixture content as illustrative, not as verified customer statements or menu guidance.</p>
  </>;

  const renderConversations = () => conversations && <>
    <section className="dash-panel"><PanelHeading title="Conversation samples" note={`${conversations.conversations.length} displayed of ${conversations.totalConversations} fixture conversations · select a row to inspect`} />
      <div className="dash-table-wrap"><table className="dash-table dash-conversations-table"><thead><tr><th>Anonymous session</th><th>Time</th><th>Customer query</th><th>Intent</th><th>Outcome</th><th aria-label="Open conversation" /></tr></thead><tbody>{conversations.conversations.map(item => <tr key={item.id} className="dash-clickable-row" onClick={() => setSelectedConversation(item)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') setSelectedConversation(item); }} tabIndex={0}>
        <td>{item.sessionId}</td><td>{new Date(item.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td className="dash-query-cell">{item.query}</td><td><span className="dash-intent">{item.intent.replaceAll('_', ' ').toLowerCase()}</span></td><td><span className={`dash-outcome ${item.converted ? 'is-converted' : ''}`}>{item.converted ? 'Converted (fixture)' : 'No conversion (fixture)'}</span></td><td><ChevronRight size={16} /></td>
      </tr>)}</tbody></table></div>
    </section>
    <p className="dash-caution">Transcript entries are fixture examples. Assistant statements are not verified current business, menu, offer, allergy, delivery, or location information.</p>
  </>;

  const renderWhatsapp = () => analytics && <>
    <div className="dash-kpis dash-kpis-three">{[
      ['WhatsApp clicks', analytics.totals.whatsappClicks], ['Completed handoffs', analytics.totals.whatsappHandoffs], ['Order intents', analytics.totals.orderIntents],
    ].map(([label, value]) => <article className="dash-kpi" key={label}><div className="dash-kpi-top"><span>{label}</span><Smartphone size={18} /></div><strong>{formatNumber(Number(value))}</strong><div className="dash-kpi-bottom"><DemoBadge /></div></article>)}</div>
    <div className="dash-two-col">
      <section className="dash-panel"><PanelHeading title="Handoffs by source" /><div className="dash-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.whatsappSourceBreakdown} margin={{ left: -15, right: 8 }}>
        <CartesianGrid vertical={false} stroke="#ece8e1" /><XAxis dataKey="source" tickLine={false} axisLine={false} tickFormatter={value => String(value).replaceAll('_', ' ')} /><YAxis tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="count" name="Handoffs" fill="#c58334" radius={[4, 4, 0, 0]} />
      </BarChart></ResponsiveContainer></div></section>
      <section className="dash-panel"><PanelHeading title="Peak handoff hours" /><div className="dash-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.peakHours} margin={{ left: -15, right: 8 }}>
        <CartesianGrid vertical={false} stroke="#ece8e1" /><XAxis dataKey="hour" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="handoffs" name="Handoffs" fill="#5d7467" radius={[4, 4, 0, 0]} />
      </BarChart></ResponsiveContainer></div></section>
    </div>
    <section className="dash-panel"><PanelHeading title="Product handoff context" /><div className="dash-table-wrap"><table className="dash-table"><thead><tr><th>Product</th><th>Illustrative handoffs</th><th>Detail views</th><th>View to handoff</th></tr></thead><tbody>{analytics.productViews.filter(item => item.whatsappHandoffs > 0).map(item => <tr key={item.productId}><td>{item.productName}</td><td>{item.whatsappHandoffs}</td><td>{item.views}</td><td>{((item.whatsappHandoffs / item.views) * 100).toFixed(1)}%</td></tr>)}</tbody></table></div></section>
  </>;

  const renderSimpleState = (kind: 'offers' | 'locations' | 'settings') => {
    if (kind === 'offers') return <section className="dash-panel"><PanelHeading title="Offers" note="No campaign performance supplied" /><div className="dash-empty-state"><ShoppingBag size={25} /><h3>No offer fixture available</h3><p>No offer impressions, clicks, or campaign details are included in the demo data. This view makes no claim about active or past campaigns.</p></div></section>;
    if (kind === 'locations') return <><div className="dash-note-card dash-caution-card"><MapPin size={19} /><p>Location-level analytics are not included in the supplied fixture. No precise address, directions, or branch performance is represented here.</p></div><section className="dash-panel"><PanelHeading title="Locations" note="Fixture coverage" /><div className="dash-empty-state"><MapPin size={25} /><h3>No location metrics supplied</h3><p>Location views and directions clicks are unavailable in this demo dataset.</p></div></section></>;
    return <>
      <section className="dash-panel"><PanelHeading title="Demo environment" note="Browser-local prototype · unauthenticated" /><div className="dash-settings-list">
        {[['Environment', 'Synthetic demo dashboard'], ['Access', 'Public demo route; no authentication'], ['Data source', 'Static demo fixtures + local browser operations'], ['Data retention', 'Operations and invoice settings stay in this browser'], ['Order authority', 'Illustrative pipeline only; not a live POS or payment system']].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong><span className="dash-read-only">Demo</span></div>)}
      </div><p className="dash-caution">Business identity fields are optional and blank until you enter verified information. Configured tax changes new order totals only; saved orders and bills are not rewritten.</p></section>
      <InvoiceSettingsForm />
    </>;
  };

  return <div className="dash-root">
    <header className="dash-demo-banner" role="status"><span className="dash-banner-mark"><Store size={16} /></span><strong>{demoLabel}</strong><span className="dash-banner-access">Unauthenticated demo</span></header>
    <div className="ops-owner-role-wrap"><RoleSwitcher current="owner" /></div>
    <div className="dash-shell">
      {mobileNavOpen && <button className="dash-nav-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`dash-sidebar ${mobileNavOpen ? 'is-open' : ''}`} aria-label="Dashboard navigation">
        <div className="dash-brand"><span className="dash-brand-mark">M</span><div><strong>Monty's</strong><small>OPERATIONS DASHBOARD</small></div><button className="dash-mobile-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={19} /></button></div>
         <div className="dash-side-demo"><DemoBadge /><span>Illustrative workspace</span></div>
         <Link to="/owner" className="dash-nav-item"><ShoppingBag size={18} /><span>Live menu &amp; offers</span></Link>
        <nav className="dash-area-switcher" aria-label="Owner dashboard areas">{visibleAreas.map(item => <button type="button" key={item.key} className={area === item.key ? 'is-active' : ''} onClick={() => goToArea(item.key)} aria-current={area === item.key ? 'page' : undefined}><item.icon size={16} /><span>{item.label}</span></button>)}</nav>
        <nav className="dash-nav" aria-label={`${ownerAreas.find(item => item.key === area)?.label || 'Dashboard'} sections`}>{visibleSections.map(item => <button type="button" key={item.id} className={`dash-nav-item ${section === item.id ? 'is-active' : ''}`} onClick={() => goTo(item.id)} aria-current={section === item.id ? 'page' : undefined}><item.icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{item.id === 'activity' && liveEvents.length > 0 && <i>{liveEvents.length}</i>}</button>)}</nav>
        <div className="dash-sidebar-foot"><span className="dash-live-dot" /><div><strong>Live in this browser</strong><small>{liveEvents.length} events observed</small></div></div>
      </aside>
      <main className="dash-main">
        <header className="dash-header">
          <div className="dash-header-title"><button className="dash-menu-toggle" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><ChevronDown size={19} /></button><div><span className="dash-eyebrow">MONTY'S BURGER / {showLanding ? 'OWNER DASHBOARD' : ownerAreas.find(item => item.key === area)?.label.toUpperCase() || 'OWNER DEMO'}</span><h1>{title}</h1></div></div>
          <div className="dash-header-controls">
            {!localSection && !showLanding && <>
            <label className="dash-range-control"><CalendarDays size={16} /><span className="dash-visually-hidden">Reporting period</span><select aria-label="Reporting period" value={range} onChange={event => setRange(Number(event.target.value) as 7 | 30)}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select><ChevronDown size={14} /></label>
            <button className="dash-refresh" type="button" onClick={() => void loadFixtures()} disabled={loading} aria-label="Refresh demo data"><RefreshCw size={16} className={loading ? 'dash-spin' : ''} /><span>Refresh</span></button>
            </>}
          </div>
        </header>
        {!localSection && !showLanding && <div className="dash-period-note"><span><Clock3 size={14} /> {range}-day fixture · traffic summed from daily samples</span><span>Updated {refreshedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span></div>}
        {!localSection && !showLanding && loadError && <div className="dash-error" role="alert"><CircleHelp size={18} /><div><strong>Demo data could not be loaded</strong><p>{loadError}</p></div><button type="button" onClick={() => void loadFixtures()}>Try again</button></div>}
        {!localSection && !showLanding && loading && !analytics && <div className="dash-loading" role="status">Loading illustrative dashboard data…</div>}
        {!localSection && !showLanding && !loading && !loadError && !analytics && <div className="dash-error" role="alert">Demo data is unavailable. Please refresh to try again.</div>}
        {showLanding && <div className="dash-content ods-home">
          <section className="ods-home-intro">
            <div><span className="dash-eyebrow">OWNER DASHBOARD</span><h2>Choose an area to get started</h2><p>Your workspace is organized around daily performance, store management, and business analysis.</p></div>
            <DemoBadge />
          </section>
          {(isEnabled('operations.overview') || isEnabled('management.inventory')) && <div className="ods-home-kpis" aria-label="Current demo indicators">
            {isModuleEnabled('operations') && isEnabled('operations.overview') && <article><span>Active orders</span><strong>{metrics.activeOrders}</strong><small>Browser-local demo</small></article>}
            {isModuleEnabled('operations') && isEnabled('operations.overview') && <article><span>Completed orders</span><strong>{metrics.completedOrders}</strong><small>Browser-local demo</small></article>}
            {isModuleEnabled('store_management') && isEnabled('management.inventory') && <article><span>Low-stock items</span><strong>{financeSummary.lowStock.length}</strong><small>Illustrative inventory</small></article>}
          </div>}
          {visibleAreas.length > 0 ? <section className="ods-home-grid" aria-label="Owner dashboard areas">
            {visibleAreas.map(item => <button type="button" className="ods-home-card" key={item.key} onClick={() => goToArea(item.key)}>
              <span className="ods-home-card-icon"><item.icon size={22} /></span>
              <h2>{item.label}</h2>
              <p>{item.key === 'dashboard' ? 'Your business at a glance' : item.key === 'management' ? 'Manage stock, orders, expenses and operations' : 'Understand customers, conversions and business performance'}</p>
              <span className="ods-home-card-action">Open area <ChevronRight size={16} /></span>
            </button>)}
          </section> : <section className="dash-panel"><h2>No Owner Dashboard areas are enabled</h2><p>Ask the GRUPINV Super Admin to enable an area for this deployment.</p></section>}
        </div>}
        {section === 'finance' && <div className="dash-content"><FinanceInventory onHome={() => goTo('overview')} /></div>}
        {section === 'completed' && <div className="dash-content">
          <section className="dash-panel"><PanelHeading title="Completed orders" note="Final bills follow the existing Manager → Kitchen → Manager completion pipeline." />
            <p className="dash-caution">Only completed orders are listed as final bills. Receipt generation does not create a sale or record payment.</p>
            <InvoiceHistoryTable invoices={state.invoices} orders={state.orders} completedOnly
              onView={invoice => openInvoice(invoice.id)}
              onPrint={invoice => openInvoice(invoice.id, true)}
              onDownload={invoice => downloadInvoicePdf(invoice, state.invoiceSettings.defaultPrintFormat)} />
          </section>
        </div>}
        {section === 'settings' && <div className="dash-content">{renderSimpleState('settings')}</div>}
        {!showLanding && !localSection && analytics && <div className="dash-content">
          {section === 'overview' && renderOverview()}
          {section === 'analysis' && <>
            <div className="dash-note-card"><CircleHelp size={18} /><p>Traffic graphs and headline KPIs use the selected daily synthetic sample. Other fixture tabs have separate 30-day sample baselines. Browser-local order graphs are separate and contain no production revenue.</p></div>
            <OwnerTrafficCharts days={periodDaily} />
            <OwnerOrderCharts statuses={websiteStatuses} products={websiteInsights.products} />
          </>}
          {section === 'conversions' && renderConversions()}
          {section === 'menu' && renderMenu()}
          {section === 'insights' && renderInsights()}
          {section === 'conversations' && renderConversations()}
          {section === 'whatsapp' && renderWhatsapp()}
          {(section === 'offers' || section === 'locations') && renderSimpleState(section)}
          {section === 'activity' && <>
            <section className="dash-panel"><PanelHeading title="Order pipeline activity" note="Shared order-state activity · browser-local demo data" /><OrderActivityList events={state.activity} /></section>
            <section className="dash-panel"><PanelHeading title="Live browser activity" note="Local analytics events; separate from demo order-state activity and fixture totals" /><div className="dash-live-callout"><span className="dash-live-dot" /><span>Live in this browser</span><strong>{liveEvents.length}</strong><small>observed events</small></div><LiveEventList events={activeEvents} productName={productName} sessionId={sessionId} /></section>
          </>}
        </div>}
        <footer className="dash-footer"><span>Monty's Burger · Owner demo</span><span>Unauthenticated · browser-local activity only</span></footer>
      </main>
    </div>
    {selectedConversation && <div className="dash-drawer-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedConversation(null); }}>
      <aside className="dash-drawer" role="dialog" aria-modal="true" aria-labelledby="dash-drawer-title">
        <div className="dash-drawer-header"><div><span className="dash-eyebrow">ILLUSTRATIVE TRANSCRIPT · DEMO DATA</span><h2 id="dash-drawer-title">Conversation detail</h2></div><button type="button" aria-label="Close conversation detail" onClick={() => setSelectedConversation(null)}><X size={20} /></button></div>
        <div className="dash-drawer-meta"><span>{selectedConversation.sessionId}</span><span>{new Date(selectedConversation.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span><span>{selectedConversation.intent.replaceAll('_', ' ').toLowerCase()}</span></div>
        <div className="dash-transcript"><div className="dash-message dash-user-message"><small>Customer · fixture text</small><p>{selectedConversation.query}</p></div><div className="dash-message dash-assistant-message"><small>Assistant · fixture text, not verified guidance</small><p>{selectedConversation.response}</p></div></div>
        <section className="dash-recommendations"><h3>Recommended menu items · fixture IDs</h3>{selectedConversation.recommendationIds.length ? selectedConversation.recommendationIds.map(id => <span key={id}>{productName(id)} <small>{id}</small></span>) : <p>No recommendation IDs recorded in this fixture entry.</p>}</section>
        <div className="dash-drawer-outcome"><span>Fixture outcome</span><strong>{selectedConversation.converted ? 'Converted' : 'No conversion recorded'}</strong></div>
        <p className="dash-caution">This synthetic transcript is not a verified customer exchange. Do not rely on the quoted assistant response as current business information.</p>
      </aside>
    </div>}
    {selectedInvoice && <InvoicePreviewDialog key={selectedInvoice.id} invoice={selectedInvoice} defaultFormat={state.invoiceSettings.defaultPrintFormat} autoPrint={autoPrintInvoiceId === selectedInvoice.id} onClose={() => { setInvoiceId(null); setAutoPrintInvoiceId(null); }} />}
  </div>;
}

function LiveEventList({ events, productName, sessionId }: { events: EventRecord[]; productName: (id?: unknown, name?: unknown) => string; sessionId?: string }) {
  if (!events.length) return <div className="dash-activity-empty"><Activity size={20} /><p>No browser events yet. Interactions on this site may appear here when analytics records them.</p></div>;
  return <ol className="dash-activity-list">{events.map(item => <li key={item.id}>
    <span className="dash-event-icon"><Activity size={16} /></span><div className="dash-event-main"><strong>{describeEvent(item, productName)}</strong><span>{item.event === 'ai_query' && item.properties.intent ? `Intent: ${String(item.properties.intent).replaceAll('_', ' ').toLowerCase()}` : item.event === 'whatsapp_handoff' ? `Source: ${String(item.properties.source ?? 'not specified').replaceAll('_', ' ')}` : `Page: ${item.page || 'not specified'}`}</span><small>Anonymous ID: {item.sessionId}{sessionId && item.sessionId === sessionId ? ' · this session' : ''}</small></div><time dateTime={item.timestamp}>{new Date(item.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
  </li>)}</ol>;
}