import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Boxes, ClipboardList, Plus, RotateCcw, Trash2, TrendingDown } from 'lucide-react';
import { stockRows } from '../finance';
import { useOperations } from '../operations';
import './inventory-operations.css';

const todayInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const quantity = (value: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);
const dateLabel = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export function ManagerInventoryControls() {
  const ops = useOperations();
  const rows = useMemo(() => stockRows(ops.finance), [ops.finance]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>, kind: 'purchase' | 'wastage' | 'adjustment') => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) || '').trim();
    const num = (key: string) => Number(data.get(key));
    try {
      if (kind === 'purchase') {
        const item = ops.finance.items.find(entry => entry.id === text('itemId'));
        if (!item) throw new Error('Choose a stock item.');
        ops.addPurchase({
          date: text('date'), itemId: item.id, category: item.category, supplier: text('supplier'),
          quantity: num('quantity'), unit: item.unit, totalCost: num('totalCost'),
          received: data.get('received') === 'on', notes: text('notes'),
        });
        setNotice('Purchase recorded in this browser.');
      } else if (kind === 'wastage') {
        ops.recordWastage({ itemId: text('itemId'), quantity: num('quantity'), date: text('date'), reason: text('reason'), notes: text('notes') });
        setNotice('Wastage recorded and current stock updated.');
      } else {
        ops.adjustStock({ itemId: text('itemId'), quantityDelta: num('quantityDelta'), unitCost: text('unitCost') ? num('unitCost') : undefined, date: text('date'), reason: text('reason'), notes: text('notes') });
        setNotice('Stock adjustment recorded.');
      }
      setError('');
      form.reset();
      const dateField = form.elements.namedItem('date');
      if (dateField instanceof HTMLInputElement) dateField.value = todayInput();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the inventory record.');
    }
  };

  const remove = (kind: 'purchase' | 'wastage', id: string, description: string) => {
    if (!window.confirm(`Delete ${description}? This changes local stock and finance totals.`)) return;
    try {
      if (kind === 'purchase') ops.deletePurchase(id);
      else ops.deleteWastage(id);
      setNotice(`${description} deleted.`);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'This record could not be deleted.');
    }
  };

  return <div className="inventory-ops">
    <div className="inventory-ops-trust"><AlertTriangle size={15} /><span>Operational demo only · browser-local counts and purchase records are not verified physical stock or a live supplier/POS connection.</span></div>
    {notice && <div className="inventory-ops-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification">×</button></div>}
    {error && <div className="inventory-ops-error" role="alert">{error}<button type="button" onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
    <section className="ops-panel">
      <div className="ops-panel-head"><div><h3>Current stock</h3><p>On-hand counts and reorder thresholds · not date-filtered</p></div><Boxes size={17} /></div>
      <div className="inv-ops-table-wrap"><table className="inv-ops-table">
        <thead><tr><th>Stock item</th><th>On hand</th><th>Reorder at</th><th>Readiness</th></tr></thead>
        <tbody>{rows.map(item => <tr key={item.id}>
          <td><strong>{item.name}</strong><small>{item.category}</small></td>
          <td>{quantity(item.current)} {item.unit}</td>
          <td><label className="inv-ops-reorder"><span className="inv-ops-sr-only">Reorder quantity for {item.name}</span><input type="number" min="0" step="0.01" value={item.reorderLevel} onChange={event => {
            try { ops.updateInventorySettings(item.id, Number(event.target.value)); setError(''); }
            catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not update the reorder level.'); }
          }} /> {item.unit}</label></td>
          <td><span className={`inv-ops-status is-${item.status.toLowerCase().replace(' ', '-')}`}>{item.status}</span></td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <div className="inv-ops-form-grid">
      <details className="ops-panel inv-ops-form-panel"><summary><span><Plus size={16} /> Record purchase</span><small>Add a supplier purchase to stock</small></summary>
        <form className="inv-ops-form" onSubmit={event => submit(event, 'purchase')}>
          <label>Date<input name="date" type="date" defaultValue={todayInput()} required /></label>
          <label>Stock item<select name="itemId" required defaultValue=""><option value="" disabled>Select item</option>{ops.finance.items.map(item => <option value={item.id} key={item.id}>{item.name} · {item.unit}</option>)}</select></label>
          <label>Supplier<input name="supplier" placeholder="Supplier name" /></label>
          <label>Quantity<input name="quantity" type="number" min="0.01" step="0.01" required /></label>
          <label>Total cost (₹)<input name="totalCost" type="number" min="0" step="0.01" required /></label>
          <label className="inv-ops-check"><input name="received" type="checkbox" defaultChecked /> Stock received</label>
          <label className="inv-ops-wide">Notes <span>(optional)</span><textarea name="notes" rows={2} /></label>
          <button className="ops-btn ops-btn-primary inv-ops-wide" type="submit">Save purchase</button>
        </form>
      </details>
      <details className="ops-panel inv-ops-form-panel"><summary><span><TrendingDown size={16} /> Record wastage</span><small>Reduce on-hand quantity for spoilage or loss</small></summary>
        <form className="inv-ops-form" onSubmit={event => submit(event, 'wastage')}>
          <label>Date<input name="date" type="date" defaultValue={todayInput()} required /></label>
          <label>Stock item<select name="itemId" required defaultValue=""><option value="" disabled>Select item</option>{rows.map(item => <option value={item.id} key={item.id}>{item.name} · {quantity(item.current)} {item.unit}</option>)}</select></label>
          <label>Quantity<input name="quantity" type="number" min="0.01" step="0.01" required /></label>
          <label>Reason<select name="reason" defaultValue="Spoiled"><option>Spoiled</option><option>Expired</option><option>Damaged</option><option>Cooking Error</option><option>Cancelled Order</option><option>Overproduction</option><option>Other</option></select></label>
          <label className="inv-ops-wide">Notes <span>(optional)</span><textarea name="notes" rows={2} /></label>
          <button className="ops-btn ops-btn-primary inv-ops-wide" type="submit">Save wastage</button>
        </form>
      </details>
      <details className="ops-panel inv-ops-form-panel"><summary><span><RotateCcw size={16} /> Adjust stock count</span><small>Record a physical-count correction or opening balance</small></summary>
        <form className="inv-ops-form" onSubmit={event => submit(event, 'adjustment')}>
          <label>Date<input name="date" type="date" defaultValue={todayInput()} required /></label>
          <label>Stock item<select name="itemId" required defaultValue=""><option value="" disabled>Select item</option>{ops.finance.items.map(item => <option value={item.id} key={item.id}>{item.name} · {item.unit}</option>)}</select></label>
          <label>Quantity change<input name="quantityDelta" type="number" step="0.01" required placeholder="Use − to reduce" /></label>
          <label>Unit cost for added stock (₹)<input name="unitCost" type="number" min="0" step="0.01" /></label>
          <label className="inv-ops-wide">Reason<input name="reason" required placeholder="Count correction, opening balance…" /></label>
          <label className="inv-ops-wide">Notes <span>(optional)</span><textarea name="notes" rows={2} /></label>
          <button className="ops-btn ops-btn-primary inv-ops-wide" type="submit">Save adjustment</button>
        </form>
      </details>
    </div>
    <section className="ops-panel">
      <div className="ops-panel-head"><div><h3>Recent purchases</h3><p>Stored purchase lines; deleting received stock checks that it is not already used.</p></div><ClipboardList size={17} /></div>
      {ops.finance.purchases.length ? <div className="inv-ops-table-wrap"><table className="inv-ops-table"><thead><tr><th>Date</th><th>Item</th><th>Supplier</th><th>Qty</th><th>Purchase cost</th><th>Stock</th><th /></tr></thead><tbody>{[...ops.finance.purchases].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(row => <tr key={row.id}><td>{dateLabel(row.date)}</td><td><strong>{row.itemName}</strong></td><td>{row.supplier}</td><td>{quantity(row.quantity)} {row.unit}</td><td>₹{quantity(row.totalCost)}</td><td>{row.received ? 'Received' : 'Awaiting'}</td><td><button className="inv-ops-delete" type="button" aria-label={`Delete purchase of ${row.itemName}`} onClick={() => remove('purchase', row.id, `purchase of ${row.itemName}`)}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div> : <div className="ops-empty">No purchases recorded yet.</div>}
    </section>
    <section className="ops-panel">
      <div className="ops-panel-head"><div><h3>Recent wastage</h3><p>Wastage immediately reduces the recorded on-hand stock.</p></div><TrendingDown size={17} /></div>
      {ops.finance.wastage.length ? <div className="inv-ops-table-wrap"><table className="inv-ops-table"><thead><tr><th>Date</th><th>Item</th><th>Quantity</th><th>Reason</th><th /></tr></thead><tbody>{[...ops.finance.wastage].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(row => <tr key={row.id}><td>{dateLabel(row.date)}</td><td><strong>{row.itemName}</strong></td><td>{quantity(row.quantity)} {row.unit}</td><td>{row.reason}</td><td><button className="inv-ops-delete" type="button" aria-label={`Delete wastage for ${row.itemName}`} onClick={() => remove('wastage', row.id, `wastage for ${row.itemName}`)}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div> : <div className="ops-empty">No wastage recorded yet.</div>}
    </section>
  </div>;
}

export function KitchenStockReadiness() {
  const { finance } = useOperations();
  const rows = useMemo(() => stockRows(finance), [finance]);
  const attention = rows.filter(item => item.status !== 'IN STOCK').length;
  return <section className="ops-panel inv-kitchen-stock">
    <div className="ops-panel-head"><div><h3>Stock readiness</h3><p>Quantity and reorder status only · no supplier costs or profit data</p></div><Boxes size={17} /></div>
    <div className="inv-kitchen-note">Browser-local demo counts are for operational awareness; check the physical stock before preparing an order. {attention ? `${attention} item${attention === 1 ? '' : 's'} at or below reorder level.` : 'All recorded items are above their reorder levels.'}</div>
    <div className="inv-ops-table-wrap"><table className="inv-ops-table"><thead><tr><th>Ingredient / item</th><th>Recorded quantity</th><th>Status</th></tr></thead><tbody>{rows.map(item => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{quantity(item.current)} {item.unit}</td><td><span className={`inv-ops-status is-${item.status.toLowerCase().replace(' ', '-')}`}>{item.status}</span></td></tr>)}</tbody></table></div>
  </section>;
}
