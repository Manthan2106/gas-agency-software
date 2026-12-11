import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowUpRight, Boxes, CalendarDays, ChartNoAxesCombined, CircleAlert,
  CircleDollarSign, ClipboardList, Coins, FileText, Package, Pencil, Plus, RotateCcw,
  Search, ShieldAlert, ShoppingBasket, Trash2, TrendingDown, TrendingUp,
  Truck, Wallet, X,
} from 'lucide-react';
import {
  Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { menuItems } from '../../data';
import {
  financeMetrics, financePeriodBounds, stockHistory, stockRows, weightedAverageUnitCost,
  type ExpenseRecord, type FinancePeriod, type FinanceState,
  type PurchaseRecord, type Recurrence, type WastageRecord,
} from '../../finance';
import { useOperations } from '../../operations';
import { InvoiceHistoryTable } from '../invoices/InvoiceHistoryTable';
import { InvoicePreviewDialog } from '../invoices/InvoicePreviewDialog';
import { downloadInvoicePdf } from '../../invoice-pdf';
import './finance-inventory.css';

type FinanceTab = 'overview' | 'purchases' | 'stock' | 'sales' | 'invoices' | 'product-profit' | 'expenses' | 'suppliers' | 'profit-roi';
type RangeKey = 'today' | 'yesterday' | '7' | '30' | 'month' | 'lastMonth' | 'custom';
type ChartGranularity = 'day' | 'week' | 'month';
type DialogKind = 'purchase' | 'investment' | 'expense' | 'wastage' | 'adjustment' | 'recipe';
type EditRecord = PurchaseRecord | ExpenseRecord | WastageRecord;

const tabList: Array<{ id: FinanceTab; label: string; icon: typeof Boxes }> = [
  { id: 'overview', label: 'Overview', icon: ChartNoAxesCombined },
  { id: 'purchases', label: 'Purchases', icon: ShoppingBasket },
  { id: 'stock', label: 'Stock', icon: Boxes },
  { id: 'sales', label: 'Sales', icon: Coins },
  { id: 'invoices', label: 'Invoice History', icon: FileText },
  { id: 'product-profit', label: 'Product Profit', icon: TrendingUp },
  { id: 'expenses', label: 'Expenses', icon: Wallet },
  { id: 'suppliers', label: 'Suppliers', icon: Truck },
  { id: 'profit-roi', label: 'Profit & ROI', icon: CircleDollarSign },
];

const money = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(Number.isFinite(value) ? value : 0);
const moneyPrecise = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2,
}).format(Number.isFinite(value) ? value : 0);
const shortDate = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
const fullDate = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const todayInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const originText = (origin: string) => origin === 'DEMO_SYNTHETIC' ? 'SYNTHETIC' : 'DEMO ENTRY';
const sourceLabel = (source: string, orderType?: string) => orderType === 'dine_in' ? 'Dine-in'
  : source === 'website' || source === 'demo_web' ? 'Website'
    : source === 'whatsapp' || source === 'whatsapp_demo' ? 'WhatsApp'
      : source === 'delivery' ? 'Delivery'
        : source === 'counter' ? 'Counter' : 'Other';
const numberText = (value: number, digits = 0) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(value);

function OriginTag({ origin }: { origin: string }) {
  return <span className={`fi-origin ${origin === 'DEMO_SYNTHETIC' ? 'is-synthetic' : 'is-entered'}`}>{originText(origin)}</span>;
}

function Kpi({ label, value, detail, icon: Icon, tone = 'warm' }: {
  label: string; value: string; detail?: string; icon: typeof Boxes; tone?: 'warm' | 'green' | 'red' | 'neutral';
}) {
  return <article className={`fi-kpi tone-${tone}`}>
    <div className="fi-kpi-head"><span>{label}</span><Icon size={17} aria-hidden="true" /></div>
    <strong>{value}</strong>
    {detail && <small>{detail}</small>}
  </article>;
}

function EmptyState({ title, note }: { title: string; note: string }) {
  return <div className="fi-empty"><ClipboardList size={22} /><strong>{title}</strong><span>{note}</span></div>;
}

function DataTable({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`fi-table-wrap ${className}`}><table className="fi-table">{children}</table></div>;
}

function amountTone(value: number) { return value >= 0 ? 'positive' : 'negative'; }

function PeriodControl({
  range, setRange, period, customStart, setCustomStart, customEnd, setCustomEnd,
}: {
  range: RangeKey; setRange: (value: RangeKey) => void; period: FinancePeriod;
  customStart: string; setCustomStart: (value: string) => void; customEnd: string; setCustomEnd: (value: string) => void;
}) {
  return <div className="fi-period-control">
    <label><CalendarDays size={15} /><span className="fi-sr-only">Finance reporting period</span>
      <select aria-label="Finance reporting period" value={range} onChange={event => setRange(event.target.value as RangeKey)}>
        <option value="today">Today</option><option value="yesterday">Yesterday</option><option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option><option value="month">This month</option><option value="lastMonth">Last month</option><option value="custom">Custom</option>
      </select>
    </label>
    {range === 'custom' && <div className="fi-custom-dates">
      <label><span className="fi-sr-only">From date</span><input type="date" value={customStart} onChange={event => setCustomStart(event.target.value)} /></label>
      <span>to</span>
      <label><span className="fi-sr-only">To date</span><input type="date" min={customStart} value={customEnd} onChange={event => setCustomEnd(event.target.value)} /></label>
    </div>}
    <span className="fi-period-label">{shortDate(`${period.startDate}T12:00:00Z`)} – {shortDate(`${period.endDate}T12:00:00Z`)}</span>
  </div>;
}

function MetricBars({ rows, total, empty = 'No recorded spend in this period.', onSelect }: {
  rows: Array<{ category: string; amount: number }>; total: number; empty?: string; onSelect?: (category: string) => void;
}) {
  if (!rows.length || total <= 0) return <EmptyState title="No breakdown yet" note={empty} />;
  return <div className="fi-breakdown-list">{rows.map(row => (
    <button type="button" className={`fi-breakdown-row ${onSelect ? 'is-clickable' : ''}`} key={row.category} onClick={() => onSelect?.(row.category)}>
      <span className="fi-breakdown-label"><i />{row.category}</span>
      <span className="fi-breakdown-track"><i style={{ width: `${Math.min(100, row.amount / total * 100)}%` }} /></span>
      <strong>{money(row.amount)}</strong><small>{(row.amount / total * 100).toFixed(1)}%</small>
    </button>
  ))}</div>;
}

function InvestmentReturnChart({ finance, period, granularity, setGranularity }: {
  finance: FinanceState; period: FinancePeriod; granularity: ChartGranularity; setGranularity: (value: ChartGranularity) => void;
}) {
  const rows = useMemo(() => {
    const parse = (date: string) => new Date(`${date.slice(0, 10)}T00:00:00.000Z`);
    const start = parse(period.startDate), end = parse(period.endDate);
    const grouped = new Map<string, { label: string; investment: number; revenue: number; grossProfit: number; operatingProfit: number }>();
    for (let day = start.getTime(); day <= end.getTime(); day += 86_400_000) {
      const date = new Date(day);
      let key = date.toISOString().slice(0, 10);
      if (granularity === 'week') {
        const mondayOffset = (date.getUTCDay() + 6) % 7;
        key = new Date(day - mondayOffset * 86_400_000).toISOString().slice(0, 10);
      } else if (granularity === 'month') key = key.slice(0, 7);
      const labelDate = new Date(`${key.length === 7 ? `${key}-01` : key}T12:00:00.000Z`);
      grouped.set(key, { label: granularity === 'month' ? labelDate.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) : granularity === 'week' ? `Week of ${labelDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : labelDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), investment: 0, revenue: 0, grossProfit: 0, operatingProfit: 0 });
    }
    const keyFor = (value: string) => {
      const date = parse(value);
      if (granularity === 'month') return value.slice(0, 7);
      if (granularity === 'week') return new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
      return value.slice(0, 10);
    };
    const add = (date: string, key: 'investment' | 'revenue' | 'grossProfit' | 'operatingProfit', amount: number) => {
      const bucket = grouped.get(keyFor(date));
      if (bucket) bucket[key] += amount;
    };
    for (const purchase of finance.purchases) add(purchase.date, 'investment', purchase.totalCost);
    for (const investment of finance.investments) add(investment.date, 'investment', investment.amount);
    for (const sale of finance.sales) {
      add(sale.date, 'revenue', sale.revenue);
      add(sale.date, 'grossProfit', sale.revenue - sale.cogs);
      add(sale.date, 'operatingProfit', sale.revenue - sale.cogs);
    }
    for (const expense of finance.expenses) {
      if (expense.recurrence === 'none') {
        if (expense.date.slice(0, 10) < period.startDate || expense.date.slice(0, 10) > period.endDate) continue;
        add(expense.date, 'operatingProfit', -expense.amount);
      } else {
        const from = Math.max(parse(period.startDate).getTime(), parse(expense.date).getTime());
        for (let day = from; day <= end.getTime(); day += 86_400_000) {
          const date = new Date(day);
          const monthDays = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
          const yearDays = new Date(Date.UTC(date.getUTCFullYear(), 11, 31)).getUTCDate() === 366 ? 366 : 365;
          const daily = expense.recurrence === 'daily' ? expense.amount : expense.recurrence === 'weekly' ? expense.amount / 7 : expense.recurrence === 'monthly' ? expense.amount / monthDays : expense.amount / yearDays;
          add(new Date(day).toISOString(), 'operatingProfit', -daily);
        }
      }
    }
    for (const waste of finance.wastage) {
      if (waste.date.slice(0, 10) >= period.startDate && waste.date.slice(0, 10) <= period.endDate) add(waste.date, 'operatingProfit', -waste.totalCost);
    }
    return [...grouped.entries()].map(([key, row]) => ({
      ...row, key, grossProfit: Math.round(row.grossProfit), operatingProfit: Math.round(row.operatingProfit),
    })).sort((a, b) => a.key.localeCompare(b.key));
  }, [finance, period, granularity]);
  return <section className="fi-panel fi-chart-panel">
    <div className="fi-panel-head"><div><h3>Investment vs return</h3><p>Cash investment, completed-order revenue, gross profit, and estimated operating profit.</p></div>
      <div className="fi-toggle-group" role="group" aria-label="Chart interval">{(['day', 'week', 'month'] as const).map(value => <button key={value} className={granularity === value ? 'is-active' : ''} aria-pressed={granularity === value} onClick={() => setGranularity(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}</div>
    </div>
    {rows.length ? <div className="fi-chart"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={rows} margin={{ top: 10, right: 14, left: 4, bottom: 2 }}>
      <CartesianGrid vertical={false} stroke="#eee9e1" /><XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={14} /><YAxis tickLine={false} axisLine={false} tickFormatter={value => `₹${numberText(Number(value) / 1000, 0)}k`} /><Tooltip formatter={value => money(Number(value))} contentStyle={{ border: '1px solid #e7dfd3', borderRadius: 8, fontSize: 12 }} />
      <Bar dataKey="investment" name="Investment spend" fill="#d6b16e" radius={[3, 3, 0, 0]} />
      <Line dataKey="revenue" name="Completed-order revenue" stroke="#4c735e" strokeWidth={2.5} dot={{ r: 2 }} />
      <Line dataKey="grossProfit" name="Gross profit" stroke="#b67b36" strokeWidth={2} dot={false} />
      <Line dataKey="operatingProfit" name="Estimated operating profit" stroke="#8d5a51" strokeWidth={2} dot={false} />
    </ComposedChart></ResponsiveContainer></div> : <EmptyState title="No transactions in this period" note="Investment and return trends will appear when transactions fall inside the selected dates." />}
  </section>;
}

function FinanceDialog({
  kind, finance, orders, editRecord, initialMenuItemId, onClose, onSubmit,
}: {
  kind: DialogKind; finance: FinanceState; orders: Array<{ id: string; tokenNumber: string; status: string; completedAt?: string }>;
  editRecord?: EditRecord; initialMenuItemId?: string; onClose: () => void; onSubmit: (kind: DialogKind, values: Record<string, unknown>) => void;
}) {
  const initialRecipe = finance.recipes.find(entry => entry.menuItemId === (initialMenuItemId || 'MENU_ITEM_002'));
  const [error, setError] = useState('');
  const [customItem, setCustomItem] = useState(false);
  const [purchaseItemId, setPurchaseItemId] = useState(() => kind === 'purchase' && editRecord && 'supplier' in editRecord ? editRecord.itemId : '');
  const [expenseCategory, setExpenseCategory] = useState(() => kind === 'expense' && editRecord && 'category' in editRecord ? editRecord.category : '');
  const [recipeProduct, setRecipeProduct] = useState(initialMenuItemId || 'MENU_ITEM_002');
  const [recipeLines, setRecipeLines] = useState<Array<{ inventoryItemId: string; quantity: string }>>(() =>
    initialRecipe?.components.map(line => ({ inventoryItemId: line.inventoryItemId, quantity: String(line.quantity) })) || []);
  const purchase = kind === 'purchase' && editRecord && 'supplier' in editRecord ? editRecord : undefined;
  const expense = kind === 'expense' && editRecord && 'recurrence' in editRecord ? editRecord : undefined;
  const waste = kind === 'wastage' && editRecord && 'reason' in editRecord ? editRecord : undefined;
  const menuItem = menuItems.find(item => item.id === recipeProduct);
  const itemForPurchase = finance.items.find(item => item.id === purchaseItemId);
  const title = kind === 'purchase' ? purchase ? 'Edit purchase' : 'Add purchase'
    : kind === 'investment' ? 'Record investment'
      : kind === 'expense' ? expense ? 'Edit expense' : 'Add expense'
        : kind === 'wastage' ? waste ? 'Edit wastage entry' : 'Record wastage'
          : kind === 'adjustment' ? 'Adjust stock count' : 'Edit recipe & food cost';
  const currentRecipe = finance.recipes.find(recipe => recipe.menuItemId === recipeProduct);
  const updateRecipeProduct = (id: string) => {
    setRecipeProduct(id);
    const recipe = finance.recipes.find(entry => entry.menuItemId === id);
    setRecipeLines(recipe?.components.map(line => ({ inventoryItemId: line.inventoryItemId, quantity: String(line.quantity) })) || []);
  };
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) || '').trim();
    const num = (key: string) => Number(data.get(key));
    try {
      if (kind === 'recipe') {
        const components = recipeLines.filter(line => line.inventoryItemId && Number(line.quantity) > 0)
          .map(line => ({ inventoryItemId: line.inventoryItemId, quantity: Number(line.quantity) }));
        onSubmit(kind, { menuItemId: recipeProduct, components });
      } else if (kind === 'purchase') {
        const itemId = text('itemId');
        onSubmit(kind, {
          date: text('date'), itemId: itemId && itemId !== '__new' ? itemId : undefined,
          itemName: itemId === '__new' ? text('itemName') : undefined,
          category: itemId === '__new' ? text('category') : itemForPurchase?.category || text('category'),
          supplier: text('supplier'), quantity: num('quantity'),
          unit: itemId === '__new' ? text('unit') : itemForPurchase?.unit,
          totalCost: num('totalCost'), paymentMethod: text('paymentMethod'), reference: text('reference'),
          received: data.get('received') === 'on', notes: text('notes'),
        });
      } else if (kind === 'investment') {
        onSubmit(kind, { date: text('date'), name: text('name'), category: text('category'), amount: num('amount'), supplier: text('supplier'), notes: text('notes') });
      } else if (kind === 'expense') {
        onSubmit(kind, { date: text('date'), name: text('name'), category: text('category'), amount: num('amount'), recurrence: text('recurrence') as Recurrence, vendor: text('vendor'), orderId: text('orderId'), notes: text('notes') });
      } else if (kind === 'wastage') {
        onSubmit(kind, { itemId: text('itemId'), quantity: num('quantity'), reason: text('reason'), date: text('date'), notes: text('notes') });
      } else {
        onSubmit(kind, { itemId: text('itemId'), quantityDelta: num('quantityDelta'), reason: text('reason'), date: text('date'), unitCost: text('unitCost') ? num('unitCost') : undefined, notes: text('notes') });
      }
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save this record.');
    }
  };
  const safeSubmit = (event: FormEvent<HTMLFormElement>) => {
    try { handleSubmit(event); } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not save this record.'); }
  };
  return <div className="fi-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="fi-dialog" role="dialog" aria-modal="true" aria-labelledby="fi-dialog-title">
      <div className="fi-dialog-head"><div><span className="fi-eyebrow">LOCAL DEMO RECORD</span><h2 id="fi-dialog-title">{title}</h2></div><button type="button" className="fi-icon-button" aria-label="Close form" onClick={onClose}><X size={18} /></button></div>
      {kind === 'recipe' && <p className="fi-dialog-note">Recipe quantities are editable demo assumptions until the restaurant confirms its actual build and prep weights.</p>}
      <form className="fi-form" onSubmit={safeSubmit}>
        {kind === 'purchase' && <>
          <label className="fi-field">Purchase date<input name="date" type="date" defaultValue={purchase ? purchase.date.slice(0, 10) : todayInput()} required /></label>
          <label className="fi-field">Stock item<select name="itemId" value={purchaseItemId} required onChange={event => { setPurchaseItemId(event.target.value); setCustomItem(event.target.value === '__new'); }}>
            <option value="" disabled>Choose stock item</option>{finance.items.map(item => <option key={item.id} value={item.id}>{item.name} · {item.unit}</option>)}<option value="__new">+ Add a new stock item</option>
          </select></label>
          {customItem && <div className="fi-form-grid">
            <label className="fi-field">New item name<input name="itemName" required placeholder="e.g. Cooking oil" /></label>
            <label className="fi-field">Category<input name="category" required list="fi-stock-categories" placeholder="e.g. Pantry" /><datalist id="fi-stock-categories"><option>Protein</option><option>Bread</option><option>Dairy</option><option>Produce</option><option>Sauces</option><option>Sides</option><option>Packaging</option><option>Add-ons</option><option>Other</option></datalist></label>
            <label className="fi-field">Unit<input name="unit" required placeholder="kg, pcs, litres…" /></label>
          </div>}
          <div className="fi-form-grid">
            <label className="fi-field">Supplier<input name="supplier" defaultValue={purchase?.supplier || ''} placeholder="Supplier name" /></label>
            <label className="fi-field">Quantity<input name="quantity" type="number" min="0.01" step="0.01" defaultValue={purchase?.quantity ?? ''} required /></label>
            <label className="fi-field">Total cost<input name="totalCost" type="number" min="0" step="0.01" defaultValue={purchase?.totalCost ?? ''} required /></label>
            <label className="fi-field">Payment method <span className="fi-optional">optional</span><input name="paymentMethod" defaultValue={purchase?.paymentMethod || ''} placeholder="Cash, UPI, card…" /></label>
            <label className="fi-field">Invoice / reference <span className="fi-optional">optional</span><input name="reference" defaultValue={purchase?.reference || ''} placeholder="Invoice number" /></label>
          </div>
          <label className="fi-field">Notes <span className="fi-optional">optional</span><textarea name="notes" rows={2} defaultValue={purchase?.notes || ''} /></label>
          <label className="fi-checkbox"><input name="received" type="checkbox" defaultChecked={purchase?.received ?? true} /><span>Stock received — add this quantity to on-hand inventory</span></label>
        </>}
        {kind === 'investment' && <>
          <div className="fi-form-grid">
            <label className="fi-field">Date<input name="date" type="date" defaultValue={todayInput()} required /></label>
            <label className="fi-field">Amount<input name="amount" type="number" min="0.01" step="0.01" required /></label>
          </div>
          <label className="fi-field">Investment name<input name="name" required placeholder="e.g. Grill replacement" /></label>
          <label className="fi-field">Category<input name="category" list="fi-investment-categories" required placeholder="Equipment, Technology, Marketing…" /><datalist id="fi-investment-categories"><option>Equipment / One-time costs</option><option>Packaging</option><option>Technology</option><option>Marketing</option><option>Delivery / Logistics</option><option>Maintenance</option><option>Other</option></datalist></label>
          <label className="fi-field">Supplier <span className="fi-optional">optional</span><input name="supplier" /></label>
          <label className="fi-field">Notes <span className="fi-optional">optional</span><textarea name="notes" rows={2} /></label>
        </>}
        {kind === 'expense' && <>
          <div className="fi-form-grid">
            <label className="fi-field">Date<input name="date" type="date" defaultValue={expense?.date.slice(0, 10) || todayInput()} required /></label>
            <label className="fi-field">Amount per period<input name="amount" type="number" min="0.01" step="0.01" defaultValue={expense?.amount ?? ''} required /></label>
          </div>
          <label className="fi-field">Expense name<input name="name" defaultValue={expense?.name || ''} required placeholder="e.g. Electricity, hosting, delivery" /></label>
          <label className="fi-field">Category<input name="category" list="fi-expense-categories" value={expenseCategory} onChange={event => setExpenseCategory(event.target.value)} required placeholder="Utilities, Staff, Technology…" /><datalist id="fi-expense-categories"><option>Delivery</option><option>Technology</option><option>Marketing</option><option>Utilities</option><option>Rent</option><option>Staff</option><option>Maintenance</option><option>Packaging</option><option>Other</option></datalist></label>
          <label className="fi-field">Frequency<select name="recurrence" defaultValue={expense?.recurrence || 'none'}><option value="none">One-time</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>
          {expenseCategory.toLowerCase().includes('delivery') && <label className="fi-field">Attach to completed order <span className="fi-optional">optional</span><select name="orderId" defaultValue={expense?.orderId || ''}><option value="">No order linked</option>{orders.filter(order => order.status === 'COMPLETED').map(order => <option value={order.id} key={order.id}>{order.tokenNumber} · completed demo order</option>)}</select></label>}
          <label className="fi-field">Vendor <span className="fi-optional">optional</span><input name="vendor" defaultValue={expense?.vendor || ''} /></label>
          <label className="fi-field">Notes <span className="fi-optional">optional</span><textarea name="notes" rows={2} defaultValue={expense?.notes || ''} /></label>
          <p className="fi-dialog-note">Recurring costs are allocated across the selected date range. Linked delivery costs are separated from general operating expenses.</p>
        </>}
        {kind === 'wastage' && <>
          <div className="fi-form-grid">
            <label className="fi-field">Date<input name="date" type="date" defaultValue={waste?.date.slice(0, 10) || todayInput()} required /></label>
            <label className="fi-field">Ingredient<select name="itemId" defaultValue={waste?.itemId || ''} required><option value="" disabled>Choose stock item</option>{finance.items.map(item => <option value={item.id} key={item.id}>{item.name} · {numberText(stockRows(finance).find(row => row.id === item.id)?.current || 0, 2)} {item.unit} available</option>)}</select></label>
            <label className="fi-field">Quantity<input name="quantity" type="number" min="0.01" step="0.01" defaultValue={waste?.quantity ?? ''} required /></label>
            <label className="fi-field">Reason<select name="reason" defaultValue={waste?.reason || 'Spoiled'}><option>Spoiled</option><option>Expired</option><option>Damaged</option><option>Cooking Error</option><option>Cancelled Order</option><option>Overproduction</option><option>Other</option></select></label>
          </div>
          <label className="fi-field">Notes <span className="fi-optional">optional</span><textarea name="notes" rows={2} defaultValue={waste?.notes || ''} /></label>
          <p className="fi-dialog-note">Wastage uses the current weighted average item cost and reduces stock as soon as it is saved.</p>
        </>}
        {kind === 'adjustment' && <>
          <div className="fi-form-grid">
            <label className="fi-field">Date<input name="date" type="date" defaultValue={todayInput()} required /></label>
            <label className="fi-field">Stock item<select name="itemId" defaultValue="" required><option value="" disabled>Choose stock item</option>{finance.items.map(item => <option value={item.id} key={item.id}>{item.name} · {item.unit}</option>)}</select></label>
            <label className="fi-field">Quantity change<input name="quantityDelta" type="number" step="0.01" required placeholder="Use − to reduce stock" /></label>
            <label className="fi-field">Unit cost for added stock <span className="fi-optional">optional</span><input name="unitCost" type="number" min="0" step="0.01" /></label>
          </div>
          <label className="fi-field">Reason<input name="reason" required placeholder="Stock count correction, opening balance…" /></label>
          <label className="fi-field">Notes <span className="fi-optional">optional</span><textarea name="notes" rows={2} /></label>
        </>}
        {kind === 'recipe' && <>
          <label className="fi-field">Menu product<select name="menuItemId" value={recipeProduct} onChange={event => updateRecipeProduct(event.target.value)}>{menuItems.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
          <div className="fi-recipe-lines">
            {recipeLines.map((line, index) => <div className="fi-recipe-line" key={`${recipeProduct}-${index}`}>
              <select aria-label={`Ingredient ${index + 1}`} value={line.inventoryItemId} onChange={event => setRecipeLines(current => current.map((entry, currentIndex) => currentIndex === index ? { ...entry, inventoryItemId: event.target.value } : entry))}>
                <option value="">Choose ingredient</option>{finance.items.map(item => <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>)}
              </select>
              <input aria-label={`Quantity of ingredient ${index + 1}`} type="number" min="0.01" step="0.01" value={line.quantity} onChange={event => setRecipeLines(current => current.map((entry, currentIndex) => currentIndex === index ? { ...entry, quantity: event.target.value } : entry))} />
              <span>{finance.items.find(item => item.id === line.inventoryItemId)?.unit || 'unit'}</span>
              <button type="button" className="fi-icon-button" aria-label={`Remove ingredient ${index + 1}`} onClick={() => setRecipeLines(current => current.filter((_, currentIndex) => currentIndex !== index))}><Trash2 size={15} /></button>
            </div>)}
            <button type="button" className="fi-link-button" onClick={() => setRecipeLines(current => [...current, { inventoryItemId: '', quantity: '1' }])}><Plus size={14} /> Add ingredient</button>
          </div>
          <div className="fi-recipe-preview"><span>Current recipe estimate</span><strong>{money((currentRecipe?.components || []).reduce((sum, component) => sum + component.quantity * weightedAverageUnitCost(finance, component.inventoryItemId), 0))}</strong><small>Per {menuItem?.name || 'product'} · saved sales keep their original COGS snapshot.</small></div>
        </>}
        {error && <p className="fi-form-error" role="alert">{error}</p>}
        <div className="fi-dialog-actions"><button type="button" className="fi-button fi-button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="fi-button fi-button-primary">{kind === 'recipe' ? 'Save recipe' : editRecord ? 'Save changes' : 'Save record'}</button></div>
      </form>
    </section>
  </div>;
}

function RecentTransactions({ finance, kind, onEdit }: { finance: FinanceState; kind: 'purchase' | 'expense'; onEdit: (kind: 'purchase' | 'expense', entry: PurchaseRecord | ExpenseRecord) => void }) {
  if (kind === 'purchase') {
    const rows = [...finance.purchases].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    return rows.length ? <DataTable><thead><tr><th>Date</th><th>Item / supplier</th><th>Qty</th><th>Spend</th><th>Tag</th><th /></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td>{shortDate(row.date)}</td><td><strong>{row.itemName}</strong><small>{row.supplier}</small></td><td>{numberText(row.quantity, 2)} {row.unit}</td><td>{money(row.totalCost)}</td><td><OriginTag origin={row.origin} /></td><td><button className="fi-row-action" aria-label={`Edit purchase ${row.itemName}`} onClick={() => onEdit('purchase', row)}><Pencil size={14} /></button></td></tr>)}</tbody></DataTable>
      : <EmptyState title="No purchases yet" note="Record a stock purchase to build your purchase history." />;
  }
  const rows = [...finance.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  return rows.length ? <DataTable><thead><tr><th>Date</th><th>Expense</th><th>Category</th><th>Frequency</th><th>Amount</th><th /></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td>{shortDate(row.date)}</td><td><strong>{row.name}</strong>{row.orderId && <small>Order-linked cost</small>}</td><td>{row.category}</td><td>{row.recurrence === 'none' ? 'One-time' : row.recurrence}</td><td>{money(row.amount)}{row.recurrence !== 'none' ? ` / ${row.recurrence === 'yearly' ? 'yr' : row.recurrence === 'monthly' ? 'mo' : row.recurrence === 'weekly' ? 'wk' : 'day'}` : ''}</td><td><button className="fi-row-action" aria-label={`Edit expense ${row.name}`} onClick={() => onEdit('expense', row)}><Pencil size={14} /></button></td></tr>)}</tbody></DataTable>
    : <EmptyState title="No expenses yet" note="Record operating costs and recurring expenses here." />;
}

export function FinanceInventory({ onHome }: { onHome: () => void }) {
  const ops = useOperations();
  const { finance } = ops;
  const [tab, setTab] = useState<FinanceTab>('overview');
  const [range, setRange] = useState<RangeKey>('30');
  const [customStart, setCustomStart] = useState(() => financePeriodBounds('30').startDate);
  const [customEnd, setCustomEnd] = useState(todayInput());
  const [granularity, setGranularity] = useState<ChartGranularity>('day');
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [editRecord, setEditRecord] = useState<EditRecord | undefined>();
  const [recipeTarget, setRecipeTarget] = useState('MENU_ITEM_002');
  const [selectedStock, setSelectedStock] = useState<string | null>(null);
  const [stockSearch, setStockSearch] = useState('');
  const [sortProducts, setSortProducts] = useState('profit');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [notice, setNotice] = useState('');
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [autoPrintInvoiceId, setAutoPrintInvoiceId] = useState<string | null>(null);
  const period = useMemo(() => financePeriodBounds(range, customStart, customEnd), [range, customStart, customEnd]);
  const metrics = useMemo(() => financeMetrics(finance, period), [finance, period]);
  const rows = useMemo(() => stockRows(finance), [finance]);
  const currentTab = tabList.find(item => item.id === tab);
  const now = new Date();
  const todayPeriod = financePeriodBounds('today', undefined, undefined, now);
  const monthPeriod = financePeriodBounds('month', undefined, undefined, now);
  const todayMetrics = financeMetrics(finance, todayPeriod);
  const monthMetrics = financeMetrics(finance, monthPeriod);
  const selectedItem = rows.find(item => item.id === selectedStock);
  const selectedInvoice = ops.state.invoices.find(invoice => invoice.id === invoiceId);
  const openInvoice = (id: string, print = false) => {
    setInvoiceId(id);
    setAutoPrintInvoiceId(print ? id : null);
  };

  const setModal = (kind: DialogKind, record?: EditRecord, menuItemId?: string) => {
    setEditRecord(record);
    if (kind === 'recipe') setRecipeTarget(menuItemId || 'MENU_ITEM_002');
    setDialog(kind);
    setNotice('');
  };
  const closeModal = () => { setDialog(null); setEditRecord(undefined); };
  const handleSave = (kind: DialogKind, values: Record<string, unknown>) => {
    if (kind === 'purchase') {
      const payload = values as Parameters<typeof ops.addPurchase>[0];
      if (editRecord && 'itemId' in editRecord) ops.updatePurchase(editRecord.id, payload);
      else ops.addPurchase(payload);
    } else if (kind === 'investment') ops.addInvestment(values as Parameters<typeof ops.addInvestment>[0]);
    else if (kind === 'expense') {
      const payload = values as Parameters<typeof ops.addExpense>[0];
      if (editRecord && 'recurrence' in editRecord) ops.updateExpense(editRecord.id, payload);
      else ops.addExpense(payload);
    } else if (kind === 'wastage') {
      const payload = values as Parameters<typeof ops.recordWastage>[0];
      if (editRecord && 'reason' in editRecord && 'itemId' in editRecord) ops.updateWastage(editRecord.id, payload);
      else ops.recordWastage(payload);
    } else if (kind === 'adjustment') ops.adjustStock(values as Parameters<typeof ops.adjustStock>[0]);
    else ops.saveRecipe(String(values.menuItemId), values.components as Parameters<typeof ops.saveRecipe>[1]);
    closeModal();
    setNotice(`${kind === 'recipe' ? 'Recipe and food-cost estimate' : kind === 'wastage' ? 'Wastage record' : kind === 'adjustment' ? 'Stock adjustment' : kind === 'investment' ? 'Investment record' : kind === 'expense' ? 'Expense record' : 'Purchase record'} saved in this browser.`);
  };
  const handleDelete = (kind: 'purchase' | 'expense' | 'wastage', id: string, label: string) => {
    if (!window.confirm(`Remove ${label}? Stock or profit totals may change. This only changes the local demo record.`)) return;
    try {
      if (kind === 'purchase') ops.deletePurchase(id);
      else if (kind === 'expense') ops.deleteExpense(id);
      else ops.deleteWastage(id);
      setNotice(`${label} removed.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'This record could not be removed.');
    }
  };
  const edit = (kind: 'purchase' | 'expense' | 'wastage', record: EditRecord) => setModal(kind, record);
  const filteredPurchases = metrics.purchases.filter(purchase => categoryFilter === 'all' || purchase.category === categoryFilter);
  const productRows = menuItems.map(menuItem => {
    const sold = metrics.products.find(product => product.menuItemId === menuItem.id);
    const recipe = finance.recipes.find(entry => entry.menuItemId === menuItem.id);
    const estimatedCost = (recipe?.components || []).reduce((sum, component) => sum + component.quantity * weightedAverageUnitCost(finance, component.inventoryItemId), 0);
    return {
      menuItemId: menuItem.id, name: menuItem.name, sellingPrice: menuItem.price,
      units: sold?.units || 0, revenue: sold?.revenue || 0, cogs: sold?.cogs || 0,
      grossProfit: sold?.grossProfit || 0, margin: sold?.margin || 0, avgPrice: sold?.averageSellingPrice || 0,
      recipe, estimatedCost, estimatedProfit: menuItem.price - estimatedCost,
      estimatedMargin: menuItem.price ? (menuItem.price - estimatedCost) / menuItem.price * 100 : 0,
    };
  }).sort((a, b) => sortProducts === 'units' ? b.units - a.units || b.revenue - a.revenue
    : sortProducts === 'revenue' ? b.revenue - a.revenue
      : sortProducts === 'margin' ? b.margin - a.margin
        : sortProducts === 'worst' ? a.margin - b.margin
          : b.grossProfit - a.grossProfit);
  const spendTotal = metrics.spendCategories.reduce((sum, row) => sum + row.amount, 0);
  const currentStockRows = rows.filter(row => `${row.name} ${row.category}`.toLowerCase().includes(stockSearch.toLowerCase()));

  return <div className="fi-root">
    <section className="fi-hero">
      <div><span className="fi-eyebrow">OWNER FINANCIAL OPERATING CENTER</span><h2>Finance &amp; Inventory</h2><p>Track investment, completed-order sales, stock movement, product cost, and estimated operating profit in one place.</p>
        <div className="fi-trust-line"><OriginTag origin="DEMO_SYNTHETIC" /><span>Browser-local demo · no payment or POS integration · not verified restaurant accounts</span></div>
      </div>
      <div className="fi-hero-actions"><button className="fi-button fi-button-quiet" onClick={onHome}>Owner Home</button><button className="fi-button fi-button-primary" onClick={() => setModal('purchase')}><Plus size={15} /> Add purchase</button></div>
    </section>
    <div className="fi-toolbar">
      <nav className="fi-tabs" aria-label="Finance and inventory sections">{tabList.map(item => <button type="button" key={item.id} onClick={() => { setTab(item.id); setCategoryFilter('all'); }} className={tab === item.id ? 'is-active' : ''} aria-current={tab === item.id ? 'page' : undefined}><item.icon size={15} /><span>{item.label}</span></button>)}</nav>
      <PeriodControl range={range} setRange={setRange} period={period} customStart={customStart} setCustomStart={setCustomStart} customEnd={customEnd} setCustomEnd={setCustomEnd} />
    </div>
    {notice && <div className="fi-notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss notice"><X size={14} /></button></div>}
    <div className="fi-tab-intro"><div><span className="fi-eyebrow">{currentTab?.label.toUpperCase()}</span><h2>{tab === 'overview' ? 'How much is in—and how much is coming back?' : currentTab?.label}</h2></div><span className="fi-date-range">{period.startDate} — {period.endDate}</span></div>

    {tab === 'overview' && <>
      <div className="fi-kpis">
        <Kpi label="Total invested to date" value={money(metrics.totalInvested)} detail="Inventory purchases + one-time investments" icon={Wallet} />
        <Kpi label="Completed-order revenue" value={money(metrics.revenue)} detail={`${metrics.salesCount} completed demo orders · selected period`} icon={TrendingUp} tone="green" />
        <Kpi label="Current stock value" value={money(metrics.currentStockValue)} detail="Current quantity × weighted average cost" icon={Boxes} />
        <Kpi label="Cost of goods sold" value={money(metrics.cogs)} detail="Ingredient cost snapshots at order completion" icon={ShoppingBasket} />
        <Kpi label="Gross profit" value={money(metrics.grossProfit)} detail="Revenue − COGS" icon={ArrowUpRight} tone={metrics.grossProfit >= 0 ? 'green' : 'red'} />
        <Kpi label="Other operating expenses" value={money(metrics.otherExpenses)} detail="Delivery and wastage shown separately" icon={TrendingDown} tone="neutral" />
        <Kpi label="Estimated operating profit" value={money(metrics.estimatedOperatingProfit)} detail="After delivery, wastage, and operating expenses" icon={CircleDollarSign} tone={metrics.estimatedOperatingProfit >= 0 ? 'green' : 'red'} />
        <Kpi label="ROI · selected period" value={`${metrics.roi.toFixed(1)}%`} detail="Period estimated profit ÷ total investment" icon={ChartNoAxesCombined} tone={metrics.roi >= 0 ? 'green' : 'red'} />
      </div>
      <div className="fi-kpi-explainer"><ShieldAlert size={15} /><span>Revenue comes only from completed orders in the browser-local demo pipeline. It is illustrative order value, not payment-confirmed or official accounting revenue.</span></div>
      <div className="fi-overview-grid">
        <InvestmentReturnChart finance={finance} period={period} granularity={granularity} setGranularity={setGranularity} />
        <section className="fi-panel">
          <div className="fi-panel-head"><div><h3>Total invested breakdown</h3><p>To date · purchases and one-time investment records.</p></div><button className="fi-text-button" onClick={() => setModal('investment')}><Plus size={14} /> Add investment</button></div>
          <MetricBars rows={metrics.investmentBreakdown.filter(row => row.amount > 0)} total={metrics.totalInvested} empty="Add a purchase or investment to see the breakdown." />
        </section>
      </div>
      <div className="fi-summary-grid">
        {[{ label: 'Today', data: todayMetrics }, { label: 'This month', data: monthMetrics }].map(({ label, data }) => <section className="fi-panel fi-period-summary" key={label}>
          <div className="fi-panel-head"><div><span className="fi-eyebrow">{label.toUpperCase()}</span><h3>{label} business summary</h3></div><span className="fi-summary-orders">{data.salesCount} order{data.salesCount === 1 ? '' : 's'}</span></div>
          <div className="fi-summary-values">
            <div><span>Sales revenue</span><strong>{money(data.revenue)}</strong></div>
            <div><span>Food cost (COGS)</span><strong>{money(data.cogs)}</strong></div>
            <div><span>Gross profit</span><strong className={amountTone(data.grossProfit)}>{money(data.grossProfit)}</strong></div>
            <div><span>Delivery</span><strong>{money(data.deliveryCosts)}</strong></div>
            <div><span>Other expenses</span><strong>{money(data.otherExpenses)}</strong></div>
            <div><span>Wastage</span><strong>{money(data.wasteValue)}</strong></div>
            <div className="is-total"><span>Estimated operating profit</span><strong className={amountTone(data.estimatedOperatingProfit)}>{money(data.estimatedOperatingProfit)}</strong></div>
          </div>
        </section>)}
      </div>
      <div className="fi-overview-grid">
        <section className="fi-panel"><div className="fi-panel-head"><div><h3>Where money went</h3><p>Cash spend in selected dates · inventory purchases, investment, and expenses.</p></div><button className="fi-text-button" onClick={() => setTab('profit-roi')}>View profit &amp; ROI <ArrowUpRight size={14} /></button></div><MetricBars rows={metrics.spendCategories} total={spendTotal} /></section>
        <section className="fi-panel"><div className="fi-panel-head"><div><h3>Reorder attention</h3><p>Physical inventory status, not a finance-period snapshot.</p></div><button className="fi-text-button" onClick={() => setTab('stock')}>Open stock <ArrowUpRight size={14} /></button></div>
          {metrics.lowStock.length ? <div className="fi-alert-list">{metrics.lowStock.slice(0, 6).map(item => <button key={item.id} onClick={() => { setSelectedStock(item.id); setTab('stock'); }}><span className={`fi-stock-dot ${item.status === 'OUT' ? 'is-out' : 'is-low'}`} /><strong>{item.name}</strong><span>{numberText(item.current, 2)} {item.unit}</span><b>{item.status}</b></button>)}</div> : <div className="fi-no-alert"><Package size={17} /><span>All recorded stock is above its reorder level.</span></div>}
        </section>
      </div>
      <div className="fi-overview-grid">
        <section className="fi-panel"><div className="fi-panel-head"><div><h3>Best products by gross profit</h3><p>Selected period · sales from completed orders only.</p></div><button className="fi-text-button" onClick={() => setTab('product-profit')}>Product profit <ArrowUpRight size={14} /></button></div>
          {metrics.products.length ? <DataTable><thead><tr><th>Product</th><th>Units</th><th>Revenue</th><th>Gross profit</th><th>Margin</th></tr></thead><tbody>{[...metrics.products].sort((a, b) => b.grossProfit - a.grossProfit).slice(0, 5).map(item => <tr key={item.menuItemId}><td><strong>{item.name}</strong></td><td>{item.units}</td><td>{money(item.revenue)}</td><td className={amountTone(item.grossProfit)}>{money(item.grossProfit)}</td><td>{item.margin.toFixed(1)}%</td></tr>)}</tbody></DataTable> : <EmptyState title="No completed product sales in range" note="Product profit appears after an order is completed." />}
        </section>
        <section className="fi-panel"><div className="fi-panel-head"><div><h3>Recent purchases</h3><p>Latest additions to the purchase ledger.</p></div><button className="fi-text-button" onClick={() => setTab('purchases')}>All purchases <ArrowUpRight size={14} /></button></div><RecentTransactions finance={finance} kind="purchase" onEdit={edit} /></section>
      </div>
    </>}

    {tab === 'purchases' && <>
      <div className="fi-kpis fi-kpis-four"><Kpi label="Inventory purchased" value={money(metrics.inventoryPurchased)} detail="Purchase spend in selected dates" icon={ShoppingBasket} /><Kpi label="Current stock value" value={money(metrics.currentStockValue)} detail="All current stock; not date-filtered" icon={Boxes} /><Kpi label="Stock received" value={`${numberText(metrics.purchases.filter(row => row.received).length)} lines`} detail="Received purchases increase stock" icon={Package} /><Kpi label="Supplier count" value={`${metrics.suppliers.length}`} detail="Suppliers with purchases in period" icon={Truck} /></div>
      <div className="fi-overview-grid">
        <section className="fi-panel"><div className="fi-panel-head"><div><h3>What you bought</h3><p>Purchase spend by item category · click a category to filter the ledger.</p></div></div><MetricBars rows={metrics.purchaseCategories} total={metrics.inventoryPurchased} empty="No purchases in this date range." onSelect={category => setCategoryFilter(categoryFilter === category ? 'all' : category)} /></section>
        <section className="fi-panel"><div className="fi-panel-head"><div><h3>Inventory movement value</h3><p>Purchases are investment; consumed stock is COGS—not a second cash expense.</p></div></div><div className="fi-flow-values"><div><span>Purchased in period</span><strong>{money(metrics.inventoryPurchased)}</strong></div><div><span>Consumed in sold orders</span><strong>{money(metrics.inventoryConsumed)}</strong></div><div><span>Current unused stock</span><strong>{money(metrics.currentStockValue)}</strong></div><div><span>Wasted stock</span><strong>{money(metrics.wasteValue)}</strong></div></div></section>
      </div>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Purchase ledger</h3><p>{filteredPurchases.length} purchase line{filteredPurchases.length === 1 ? '' : 's'} · selected period{categoryFilter !== 'all' ? ` · ${categoryFilter}` : ''}</p></div><div className="fi-panel-actions">{categoryFilter !== 'all' && <button className="fi-button fi-button-quiet" onClick={() => setCategoryFilter('all')}>Clear filter</button>}<button className="fi-button fi-button-primary" onClick={() => setModal('purchase')}><Plus size={14} /> Add purchase</button></div></div>
        {filteredPurchases.length ? <DataTable><thead><tr><th>Date</th><th>Item</th><th>Category</th><th>Supplier</th><th>Quantity</th><th>Unit cost</th><th>Total cost</th><th>Payment</th><th>Reference / notes</th><th>Stock</th><th>Tag</th><th /></tr></thead><tbody>{filteredPurchases.sort((a, b) => b.date.localeCompare(a.date)).map(row => <tr key={row.id}>
          <td>{fullDate(row.date)}</td><td><strong>{row.itemName}</strong></td><td>{row.category}</td><td>{row.supplier}</td><td>{numberText(row.quantity, 2)} {row.unit}</td><td>{moneyPrecise(row.unitCost)} / {row.unit}</td><td><strong>{money(row.totalCost)}</strong></td><td>{row.paymentMethod || '—'}</td><td>{row.reference || row.notes || '—'}</td><td><span className={`fi-status ${row.received ? 'is-good' : 'is-pending'}`}>{row.received ? 'Received' : 'Awaiting'}</span></td><td><OriginTag origin={row.origin} /></td><td><button className="fi-row-action" aria-label={`Edit purchase ${row.itemName}`} onClick={() => setModal('purchase', row)}><Pencil size={14} /></button><button className="fi-row-action is-danger" aria-label={`Delete purchase ${row.itemName}`} onClick={() => handleDelete('purchase', row.id, `purchase of ${row.itemName}`)}><Trash2 size={14} /></button></td>
        </tr>)}</tbody></DataTable> : <EmptyState title="No purchases in this date range" note="Choose another period or add a purchase record." />}</section>
    </>}

    {tab === 'stock' && <>
      <div className="fi-kpis fi-kpis-four"><Kpi label="Current stock value" value={money(metrics.currentStockValue)} detail="Current physical stock × weighted average cost" icon={Boxes} /><Kpi label="Inventory consumed" value={money(metrics.inventoryConsumed)} detail="COGS of completed orders in range" icon={ShoppingBasket} /><Kpi label="Wastage this period" value={money(metrics.wasteValue)} detail="Weighted average cost at waste entry" icon={TrendingDown} tone="red" /><Kpi label="Needs reorder" value={`${metrics.lowStock.length} items`} detail="At or below configured reorder level" icon={CircleAlert} tone={metrics.lowStock.length ? 'red' : 'green'} /></div>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Physical stock</h3><p>Current quantities are not date-filtered. Select a row for movement and cost history.</p></div><div className="fi-panel-actions"><label className="fi-search"><Search size={14} /><input aria-label="Search stock items" placeholder="Search ingredients" value={stockSearch} onChange={event => setStockSearch(event.target.value)} /></label><button className="fi-button fi-button-quiet" onClick={() => setModal('adjustment')}><RotateCcw size={14} /> Adjust count</button><button className="fi-button fi-button-quiet" onClick={() => setModal('wastage')}><TrendingDown size={14} /> Record waste</button><button className="fi-button fi-button-primary" onClick={() => setModal('purchase')}><Plus size={14} /> Add purchase</button></div></div>
        {currentStockRows.length ? <DataTable><thead><tr><th>Ingredient</th><th>Purchased</th><th>Used</th><th>Wasted</th><th>Current qty</th><th>Unit cost</th><th>Current value</th><th>Reorder level</th><th>Status</th></tr></thead><tbody>{currentStockRows.map(item => <tr key={item.id} className="fi-stock-row" onClick={() => setSelectedStock(item.id)} tabIndex={0} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') setSelectedStock(item.id); }}>
          <td><strong>{item.name}</strong><small>{item.category} · history</small></td><td>{numberText(item.purchased, 2)} {item.unit}</td><td>{numberText(item.used, 2)} {item.unit}</td><td>{numberText(item.wasted, 2)} {item.unit}</td><td><strong>{numberText(item.current, 2)} {item.unit}</strong></td><td>{moneyPrecise(item.unitCost)}</td><td>{money(item.currentValue)}</td><td><label className="fi-reorder-editor" onClick={event => event.stopPropagation()}><input type="number" min="0" step="0.01" value={item.reorderLevel} aria-label={`Reorder level for ${item.name}`} onChange={event => { try { ops.updateInventorySettings(item.id, Number(event.target.value)); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update reorder level.'); } }} /> {item.unit}</label></td><td><span className={`fi-status ${item.status === 'IN STOCK' ? 'is-good' : item.status === 'LOW' ? 'is-low' : 'is-out'}`}>{item.status}</span></td>
        </tr>)}</tbody></DataTable> : <EmptyState title="No matching stock items" note="Try another search or record an inventory purchase." />}
      </section>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Wastage log</h3><p>Recorded wastage reduces stock and estimated operating profit.</p></div><button className="fi-button fi-button-primary" onClick={() => setModal('wastage')}><Plus size={14} /> Record wastage</button></div>
        {finance.wastage.length ? <DataTable><thead><tr><th>Date</th><th>Ingredient</th><th>Quantity</th><th>Reason</th><th>Cost impact</th><th>Tag</th><th /></tr></thead><tbody>{[...finance.wastage].filter(entry => entry.date.slice(0, 10) >= period.startDate && entry.date.slice(0, 10) <= period.endDate).sort((a, b) => b.date.localeCompare(a.date)).map(entry => <tr key={entry.id}><td>{fullDate(entry.date)}</td><td>{entry.itemName}</td><td>{numberText(entry.quantity, 2)} {entry.unit}</td><td>{entry.reason}{entry.notes && <small>{entry.notes}</small>}</td><td className="negative">{money(entry.totalCost)}</td><td><OriginTag origin={entry.origin} /></td><td><button className="fi-row-action" aria-label={`Edit wastage ${entry.itemName}`} onClick={() => setModal('wastage', entry)}><Pencil size={14} /></button><button className="fi-row-action is-danger" aria-label={`Delete wastage ${entry.itemName}`} onClick={() => handleDelete('wastage', entry.id, `wastage for ${entry.itemName}`)}><Trash2 size={14} /></button></td></tr>)}</tbody></DataTable> : <EmptyState title="No wastage in this date range" note="Recorded spoilage, damage, or cooking loss will appear here." />}
      </section>
      {selectedItem && <section className="fi-panel fi-history-panel"><div className="fi-panel-head"><div><span className="fi-eyebrow">STOCK AUDIT TRAIL</span><h3>{selectedItem.name}</h3><p>Current: {numberText(selectedItem.current, 2)} {selectedItem.unit} · {money(selectedItem.currentValue)}</p></div><button className="fi-icon-button" aria-label="Close stock history" onClick={() => setSelectedStock(null)}><X size={17} /></button></div>
        {stockHistory(finance, selectedItem.id).length ? <DataTable><thead><tr><th>Date</th><th>Movement</th><th>Type</th><th>Quantity change</th><th>Value</th><th>Tag</th></tr></thead><tbody>{stockHistory(finance, selectedItem.id).map(entry => <tr key={entry.id}><td>{fullDate(entry.date)}</td><td>{entry.label}</td><td>{entry.kind}</td><td className={entry.quantity < 0 ? 'negative' : 'positive'}>{entry.quantity > 0 ? '+' : ''}{numberText(entry.quantity, 2)} {entry.unit}</td><td>{money(entry.value)}</td><td><OriginTag origin={entry.origin} /></td></tr>)}</tbody></DataTable> : <EmptyState title="No item movements" note="Purchases, order consumption, wastage, and count adjustments will be shown here." />}
      </section>}
    </>}

    {tab === 'sales' && <>
      <div className="fi-kpis fi-kpis-four"><Kpi label="Completed-order revenue" value={money(metrics.revenue)} detail="Only completed pipeline orders" icon={TrendingUp} tone="green" /><Kpi label="Orders completed" value={String(metrics.salesCount)} detail={`${metrics.unitsSold} menu units sold`} icon={ClipboardList} /><Kpi label="COGS" value={money(metrics.cogs)} detail="Recipe-based cost captured at completion" icon={ShoppingBasket} /><Kpi label="Gross profit" value={money(metrics.grossProfit)} detail="Revenue less COGS" icon={CircleDollarSign} tone={metrics.grossProfit >= 0 ? 'green' : 'red'} /></div>
      <div className="fi-overview-grid"><section className="fi-panel"><div className="fi-panel-head"><div><h3>Revenue by source</h3><p>Order source is recorded when the order is created; handoff clicks are not sales.</p></div></div>
        {metrics.sources.length ? <DataTable><thead><tr><th>Source</th><th>Orders</th><th>Revenue</th><th>COGS</th><th>Delivery costs</th><th>Gross profit</th><th>After delivery</th></tr></thead><tbody>{metrics.sources.map(row => <tr key={row.source}><td><strong>{row.source}</strong></td><td>{metrics.sales.filter(sale => sourceLabel(sale.source, sale.orderType) === row.source).length}</td><td>{money(row.revenue)}</td><td>{money(row.cogs)}</td><td>{money(row.delivery)}</td><td>{money(row.grossProfit)}</td><td className={amountTone(row.operatingContribution)}>{money(row.operatingContribution)}</td></tr>)}</tbody></DataTable> : <EmptyState title="No completed orders in range" note="Only completed orders become sales records." />}
      </section><section className="fi-panel"><div className="fi-panel-head"><div><h3>Revenue mix</h3><p>Share of completed-order revenue in the selected period.</p></div></div>
        {metrics.sources.length ? <MetricBars rows={metrics.sources.map(row => ({ category: row.source, amount: row.revenue }))} total={metrics.revenue} empty="No completed revenue in this period." /> : <EmptyState title="No revenue yet" note="Orders must complete before revenue appears." />}
      </section></div>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Completed-order sales</h3><p>These rows are created from the existing Manager → Kitchen → Manager completion pipeline. No standalone sales can be entered.</p></div></div>
        {metrics.sales.length ? <DataTable><thead><tr><th>Order</th><th>Date</th><th>Source</th><th>Products</th><th>Qty</th><th>Revenue</th><th>COGS</th><th>Gross profit</th><th>Status</th><th>Tag</th></tr></thead><tbody>{[...metrics.sales].sort((a, b) => b.date.localeCompare(a.date)).map(sale => <tr key={sale.id}><td><strong>{sale.tokenNumber}</strong></td><td>{fullDate(sale.date)}</td><td>{sourceLabel(sale.source, sale.orderType)}</td><td>{sale.items.map(line => `${line.quantity} × ${line.name}`).join(', ') || 'No product detail'}</td><td>{sale.items.reduce((sum, line) => sum + line.quantity, 0)}</td><td>{money(sale.revenue)}</td><td>{money(sale.cogs)}</td><td className={amountTone(sale.revenue - sale.cogs)}>{money(sale.revenue - sale.cogs)}</td><td><span className="fi-status is-good">COMPLETED</span></td><td><OriginTag origin={sale.origin} /></td></tr>)}</tbody></DataTable> : <EmptyState title="No completed sales in this period" note="Website, counter, WhatsApp, dine-in, and delivery order value will appear when orders are completed." />}
      </section>
    </>}

    {tab === 'invoices' && <section className="fi-panel">
      <div className="fi-panel-head"><div><h3>Order receipts &amp; final bills</h3><p>Search or filter saved customer documents by date. Reopening an invoice reuses its saved number and order snapshot.</p></div></div>
      <InvoiceHistoryTable invoices={ops.state.invoices} orders={ops.state.orders} startDate={period.startDate} endDate={period.endDate}
        onView={invoice => openInvoice(invoice.id)}
        onPrint={invoice => openInvoice(invoice.id, true)}
        onDownload={invoice => downloadInvoicePdf(invoice, ops.state.invoiceSettings.defaultPrintFormat)} />
    </section>}

    {tab === 'product-profit' && <>
      <div className="fi-product-summary"><div><span className="fi-eyebrow">MENU DECISION SUPPORT</span><h3>Which products should you push?</h3><p>Historical profit uses completed orders. Recipe estimates use current weighted-average costs and your editable demo recipes.</p></div><button className="fi-button fi-button-primary" onClick={() => setModal('recipe')}><Pencil size={14} /> Edit recipes</button></div>
      <div className="fi-kpis fi-kpis-four"><Kpi label="Products with sales" value={String(metrics.products.length)} detail="In selected period" icon={Package} /><Kpi label="Menu units sold" value={String(metrics.unitsSold)} detail="Completed orders only" icon={TrendingUp} tone="green" /><Kpi label="Product gross profit" value={money(metrics.grossProfit)} detail="Historical sales less snapshotted COGS" icon={Coins} /><Kpi label="Recipes to review" value={String(productRows.filter(row => !row.recipe?.components.length).length)} detail="Products without a saved recipe" icon={CircleAlert} tone="neutral" /></div>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Product profitability</h3><p>Sort by volume, revenue, profit, or margin to find high-sales / low-margin items.</p></div><label className="fi-sort-label">Sort by<select value={sortProducts} onChange={event => setSortProducts(event.target.value)}><option value="units">Most sold</option><option value="revenue">Most revenue</option><option value="profit">Most profit</option><option value="margin">Best margin</option><option value="worst">Worst margin</option></select></label></div>
        <DataTable><thead><tr><th>Product</th><th>Units sold</th><th>Revenue</th><th>Historical cost</th><th>Gross profit</th><th>Margin</th><th>Avg. selling price</th><th>Current recipe cost</th><th>Food cost</th><th /></tr></thead><tbody>{productRows.map(row => <tr key={row.menuItemId}><td><strong>{row.name}</strong>{row.units === 0 && <small>No sales in range</small>}</td><td>{row.units}</td><td>{money(row.revenue)}</td><td>{money(row.cogs)}</td><td className={row.grossProfit < 0 ? 'negative' : row.units > 0 ? 'positive' : ''}>{money(row.grossProfit)}</td><td>{row.units ? `${row.margin.toFixed(1)}%` : '—'}</td><td>{row.units ? money(row.avgPrice) : '—'}</td><td>{row.recipe?.components.length ? money(row.estimatedCost) : 'Recipe missing'}</td><td>{row.recipe?.components.length && row.sellingPrice ? `${(row.estimatedCost / row.sellingPrice * 100).toFixed(1)}%` : '—'}</td><td><button className="fi-row-action" aria-label={`Edit ${row.name} recipe`} onClick={() => setModal('recipe', undefined, row.menuItemId)}><Pencil size={14} /></button></td></tr>)}</tbody></DataTable>
      </section>
      <div className="fi-note-card"><ShieldAlert size={17} /><span>Recipe assumptions and seed costs are synthetic until verified. Editing a recipe changes future order COGS only; past completed orders retain their original ingredient and cost snapshots.</span></div>
    </>}

    {tab === 'expenses' && <>
      <div className="fi-kpis fi-kpis-four"><Kpi label="General operating expenses" value={money(metrics.otherExpenses)} detail="Selected period, recurring costs prorated" icon={Wallet} /><Kpi label="Delivery costs" value={money(metrics.deliveryCosts)} detail="Can be linked to completed orders" icon={Truck} /><Kpi label="Wastage impact" value={money(metrics.wasteValue)} detail="Inventory loss, tracked separately" icon={TrendingDown} tone="red" /><Kpi label="Total expenses + wastage" value={money(metrics.otherExpenses + metrics.deliveryCosts + metrics.wasteValue)} detail="Excluded from inventory purchase cash spend" icon={CircleDollarSign} tone="neutral" /></div>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Expense ledger</h3><p>Recurring amounts are spread over each selected day and stop before their start date.</p></div><button className="fi-button fi-button-primary" onClick={() => setModal('expense')}><Plus size={14} /> Add expense</button></div>
        {metrics.expenses.length ? <DataTable><thead><tr><th>Start date</th><th>Expense</th><th>Category</th><th>Frequency</th><th>Selected-period cost</th><th>Order link</th><th>Tag</th><th /></tr></thead><tbody>{metrics.expenses.sort((a, b) => b.expense.date.localeCompare(a.expense.date)).map(({ expense, amount }) => <tr key={expense.id}><td>{fullDate(expense.date)}</td><td><strong>{expense.name}</strong>{expense.vendor && <small>{expense.vendor}</small>}</td><td>{expense.category}</td><td>{expense.recurrence === 'none' ? 'One-time' : `${money(expense.amount)} / ${expense.recurrence}`}</td><td>{money(amount)}</td><td>{expense.orderId ? ops.state.orders.find(order => order.id === expense.orderId)?.tokenNumber || 'Linked order' : '—'}</td><td><OriginTag origin={expense.origin} /></td><td><button className="fi-row-action" aria-label={`Edit expense ${expense.name}`} onClick={() => setModal('expense', expense)}><Pencil size={14} /></button><button className="fi-row-action is-danger" aria-label={`Delete expense ${expense.name}`} onClick={() => handleDelete('expense', expense.id, `expense ${expense.name}`)}><Trash2 size={14} /></button></td></tr>)}</tbody></DataTable> : <EmptyState title="No expenses in this date range" note="Add one-time or recurring operating costs." />}
      </section>
      <div className="fi-note-card"><CircleAlert size={17} /><span>Investment and stock purchases are not treated as profit expenses. COGS is counted when inventory is consumed; this prevents purchase spend and COGS from being subtracted twice.</span></div>
    </>}

    {tab === 'suppliers' && <>
      <div className="fi-kpis fi-kpis-four"><Kpi label="Suppliers in range" value={String(metrics.suppliers.length)} detail="Derived from recorded purchases" icon={Truck} /><Kpi label="Supplier spend" value={money(metrics.inventoryPurchased)} detail="Purchase ledger only" icon={Wallet} /><Kpi label="Largest supplier spend" value={metrics.suppliers[0] ? money(metrics.suppliers[0].spend) : money(0)} detail={metrics.suppliers[0]?.supplier || 'No supplier data'} icon={TrendingUp} /><Kpi label="Purchase lines" value={String(metrics.purchases.length)} detail="For the selected period" icon={ClipboardList} /></div>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Supplier directory</h3><p>Supplier details are aggregated from purchase entries. Add a purchase to introduce a supplier.</p></div><button className="fi-button fi-button-primary" onClick={() => setModal('purchase')}><Plus size={14} /> Add purchase</button></div>
        {metrics.suppliers.length ? <DataTable><thead><tr><th>Supplier</th><th>Items supplied</th><th>Total purchases</th><th>Last purchase</th><th>Avg. item cost</th><th>Records</th></tr></thead><tbody>{metrics.suppliers.map(supplier => <tr key={supplier.supplier}><td><strong>{supplier.supplier}</strong></td><td>{supplier.items}</td><td>{money(supplier.spend)}</td><td>{fullDate(supplier.lastPurchase)}</td><td>{moneyPrecise(supplier.averageUnitCost)}</td><td>{metrics.purchases.filter(purchase => purchase.supplier === supplier.supplier).length} in range</td></tr>)}</tbody></DataTable> : <EmptyState title="No suppliers in this date range" note="Record a purchase and include its supplier to build this view." />}
      </section>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Supplier purchase detail</h3><p>What was bought from each supplier in the selected dates.</p></div></div>{metrics.purchases.length ? <DataTable><thead><tr><th>Date</th><th>Supplier</th><th>Item</th><th>Category</th><th>Quantity</th><th>Unit cost</th><th>Total</th></tr></thead><tbody>{[...metrics.purchases].sort((a, b) => b.date.localeCompare(a.date)).map(row => <tr key={row.id}><td>{fullDate(row.date)}</td><td>{row.supplier}</td><td>{row.itemName}</td><td>{row.category}</td><td>{numberText(row.quantity, 2)} {row.unit}</td><td>{moneyPrecise(row.unitCost)}</td><td>{money(row.totalCost)}</td></tr>)}</tbody></DataTable> : <EmptyState title="No purchase detail yet" note="Purchase records will be listed here." />}</section>
    </>}

    {tab === 'profit-roi' && <>
      <div className="fi-kpis fi-kpis-four"><Kpi label="Money invested to date" value={money(metrics.totalInvested)} detail="Purchases + non-stock investments" icon={Wallet} /><Kpi label="Revenue returned in period" value={money(metrics.revenue)} detail="Completed-order value, not payment-verified" icon={TrendingUp} tone="green" /><Kpi label="Estimated operating profit" value={money(metrics.estimatedOperatingProfit)} detail="After COGS, delivery, waste, and expenses" icon={CircleDollarSign} tone={metrics.estimatedOperatingProfit >= 0 ? 'green' : 'red'} /><Kpi label="Period ROI" value={`${metrics.roi.toFixed(1)}%`} detail="Period estimated profit ÷ cumulative investment" icon={ChartNoAxesCombined} tone={metrics.roi >= 0 ? 'green' : 'red'} /></div>
      <div className="fi-roi-callout"><div className="fi-roi-icon"><ChartNoAxesCombined size={22} /></div><div><span className="fi-eyebrow">RETURN ON INVESTMENT</span><h3>{metrics.roi.toFixed(1)}% <small>for selected period</small></h3><p>ROI = estimated operating profit ÷ total invested to date × 100. The value can be negative when costs exceed completed-order profit.</p></div><div className="fi-roi-math"><span>{money(metrics.estimatedOperatingProfit)} ÷ {money(metrics.totalInvested)} × 100</span><strong>{metrics.totalInvested ? `${metrics.roi.toFixed(1)}%` : '—'}</strong></div></div>
      <div className="fi-overview-grid"><InvestmentReturnChart finance={finance} period={period} granularity={granularity} setGranularity={setGranularity} />
        <section className="fi-panel"><div className="fi-panel-head"><div><h3>Cash spend breakdown</h3><p>Selected date range · actual stored purchase, investment, and expense records.</p></div></div><MetricBars rows={metrics.spendCategories} total={spendTotal} /></section>
      </div>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Profit formula</h3><p>Purchases are cash investment and inventory; they are not subtracted again in profit.</p></div></div>
        <div className="fi-formula">
          <div><span>Completed-order revenue</span><strong>{money(metrics.revenue)}</strong></div><div className="fi-formula-op">−</div><div><span>COGS</span><strong>{money(metrics.cogs)}</strong></div><div className="fi-formula-op">=</div><div><span>Gross profit</span><strong>{money(metrics.grossProfit)}</strong></div>
          <div className="fi-formula-separator" />
          <div><span>Gross profit</span><strong>{money(metrics.grossProfit)}</strong></div><div className="fi-formula-op">−</div><div><span>Delivery</span><strong>{money(metrics.deliveryCosts)}</strong></div><div className="fi-formula-op">−</div><div><span>Wastage</span><strong>{money(metrics.wasteValue)}</strong></div><div className="fi-formula-op">−</div><div><span>Operating expenses</span><strong>{money(metrics.otherExpenses)}</strong></div><div className="fi-formula-op">=</div><div className="is-total"><span>Estimated operating profit</span><strong className={amountTone(metrics.estimatedOperatingProfit)}>{money(metrics.estimatedOperatingProfit)}</strong></div>
        </div>
        <p className="fi-formula-caveat">Estimated operating profit is not official accounting net profit. This demo does not include verified payments, tax treatment, refunds, or a complete chart of accounts.</p>
      </section>
      <section className="fi-panel"><div className="fi-panel-head"><div><h3>Investment categories to date</h3><p>Editable classifications; stock purchases and separate investment records are shown distinctly.</p></div><button className="fi-button fi-button-primary" onClick={() => setModal('investment')}><Plus size={14} /> Add investment</button></div><MetricBars rows={metrics.investmentBreakdown.filter(row => row.amount > 0)} total={metrics.totalInvested} /></section>
    </>}
    <div className="fi-footer-note"><ShieldAlert size={15} /><span>Illustrative browser-local demo data. Synthetic seed records are tagged; no live POS, payments, multi-device sync, or verified accounting feed is connected.</span></div>
    {dialog && <FinanceDialog key={`${dialog}-${recipeTarget}-${editRecord?.id || ''}`} kind={dialog} finance={finance} orders={ops.state.orders} editRecord={editRecord} initialMenuItemId={recipeTarget} onClose={closeModal} onSubmit={handleSave} />}
    {selectedInvoice && <InvoicePreviewDialog key={selectedInvoice.id} invoice={selectedInvoice} defaultFormat={ops.state.invoiceSettings.defaultPrintFormat} autoPrint={autoPrintInvoiceId === selectedInvoice.id} onClose={() => { setInvoiceId(null); setAutoPrintInvoiceId(null); }} />}
  </div>;
}
