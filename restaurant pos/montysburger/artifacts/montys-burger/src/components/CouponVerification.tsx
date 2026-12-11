import { useState, type FormEvent } from 'react';
import { api } from '../catalog-types';
import { price } from '../data';

type Claim = { id: string; code: string; total: number; discount: number; expiresAt: string; validAtLookup: boolean; redeemedAt: string | null; lines: { name: string; quantity: number }[] };
export default function CouponVerification() {
  const [id, setId] = useState(''); const [claim, setClaim] = useState<Claim | null>(null);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function verify(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setClaim(null);
    try { setClaim(await api<Claim>(`/api/coupons/claims/${encodeURIComponent(id.trim())}`)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'The reference could not be checked.'); }
    finally { setBusy(false); }
  }
  async function redeem() {
    if (!claim || !window.confirm('Mark this coupon claim as redeemed at the restaurant? It cannot be used again.')) return;
    setBusy(true); setError('');
    try {
      const saved = await api<{ redeemedAt: string }>(`/api/owner/claims/${encodeURIComponent(claim.id)}/redeem`, { method: 'POST', body: '{}' });
      setClaim({ ...claim, redeemedAt: saved.redeemedAt });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'The claim could not be redeemed.'); }
    finally { setBusy(false); }
  }
  return <section className="ol-editor"><span className="ol-kicker">WHATSAPP COUPON VERIFICATION</span><h3>Check a customer’s claim reference</h3>
    <p>Verify the server receipt, not just the coupon text in a message. A coupon claim does not confirm a restaurant order.</p>
    <form onSubmit={verify}><label className="ol-field">Claim reference<input required value={id} onChange={e => setId(e.target.value)} placeholder="Paste the customer’s claim reference" maxLength={36} /></label><button className="ol-button ol-button-gold" disabled={busy}>{busy ? 'Checking…' : 'Verify reference'}</button></form>
    {error && <p className="ol-error" role="alert">{error}</p>}
    {claim && <div role="status"><h4>{claim.redeemedAt ? 'Already redeemed — do not reuse' : claim.validAtLookup ? 'Claim found — within expiry' : 'Claim found — expired'}</h4><p><strong>{claim.code}</strong> · Discount {price(claim.discount)} · Discounted total {price(claim.total)}</p><ul>{claim.lines.map((line, index) => <li key={index}>{line.quantity} × {line.name}</li>)}</ul><p>Expires {new Date(claim.expiresAt).toLocaleString('en-IN')}.</p>{claim.validAtLookup && !claim.redeemedAt && <button className="ol-button ol-button-gold" disabled={busy} onClick={() => void redeem()}>Mark redeemed at restaurant</button>}</div>}
  </section>;
}
