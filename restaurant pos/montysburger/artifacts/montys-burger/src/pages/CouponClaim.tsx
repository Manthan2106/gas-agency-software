import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCart } from '../cart';
import { api } from '../catalog-types';
import { phone, price } from '../data';

type Quote = { code: string; subtotal: number; discount: number; total: number; lines: { name: string; quantity: number; unitPrice: number; subtotal: number }[] };
type Receipt = Quote & { id: string; expiresAt: string };
export default function CouponClaim() {
  const cart = useCart();
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') || '');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [quotedCart, setQuotedCart] = useState('');
  const fingerprint = JSON.stringify(cart.items);
  async function check(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setQuote(null); setReceipt(null);
    try {
      setQuote(await api<Quote>('/api/coupons/quote', { method: 'POST', body: JSON.stringify({ code, items: cart.items }) }));
      setQuotedCart(fingerprint); setRequestId(crypto.randomUUID());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Coupon could not be checked.'); }
    finally { setBusy(false); }
  }
  async function claim() {
    if (quotedCart !== fingerprint) { setError('Your cart changed. Check the coupon again.'); setQuote(null); return; }
    setBusy(true); setError('');
    try { setReceipt(await api<Receipt>('/api/coupons/claim', { method: 'POST', body: JSON.stringify({ code, items: cart.items, requestId }) })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Coupon claim failed.'); }
    finally { setBusy(false); }
  }
  const display = receipt || quote;
  const message = receipt ? `Hi Monty's, I'd like to request:\n${receipt.lines.map(l => `${l.quantity} × ${l.name} — ${price(l.subtotal)}`).join('\n')}\nSubtotal: ${price(receipt.subtotal)}\nCoupon ${receipt.code}: -${price(receipt.discount)}\nDiscounted total: ${price(receipt.total)}\nCoupon claim reference: ${receipt.id}\nPlease verify my coupon reference and confirm availability and the order.` : '';
  return <main className="secure-shell"><section className="secure-card">
    <span className="eyebrow">SERVER-VALIDATED DISCOUNT</span><h1>CLAIM A COUPON.</h1>
    <p>This is a coupon request for a WhatsApp handoff, not the browser-local demo checkout. No payment is collected and the restaurant has not confirmed an order.</p>
    {!cart.items.length ? <><p>Add menu items before checking a coupon.</p><Link className="btn btn-maroon" to="/menu">Browse menu</Link></> : <>
      {!receipt && <form onSubmit={check}><label className="secure-field">Coupon code<input required maxLength={32} value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setQuote(null); }} /></label><button className="btn btn-maroon" disabled={busy}>Check discount</button></form>}
      {error && <p role="alert" className="secure-error">{error}</p>}
      {display && <div className="secure-quote">
        {display.lines.map((l, i) => <p key={i}><span>{l.quantity} × {l.name}</span><strong>{price(l.subtotal)}</strong></p>)}
        <p><span>Subtotal</span><strong>{price(display.subtotal)}</strong></p>
        <p><span>Coupon {display.code}</span><strong>−{price(display.discount)}</strong></p>
        <p><span>Discounted total</span><strong>{price(display.total)}</strong></p>
      </div>}
      {quote && !receipt && <><p>Claiming consumes one use of this coupon, even if you do not send the WhatsApp message. The server will recheck expiry, prices and remaining limits.</p><button className="btn btn-gold" disabled={busy || quotedCart !== fingerprint} onClick={() => void claim()}>{busy ? 'Checking…' : 'Claim coupon'}</button></>}
      {receipt && <><p role="status">Coupon claimed. Share this reference with the restaurant team:</p><code className="secure-user-id">{receipt.id}</code><p>Valid until {new Date(receipt.expiresAt).toLocaleString('en-IN')}. The team must verify this reference and confirm your order.</p><a className="btn btn-gold" href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">Request order on WhatsApp</a></>}
    </>}
    <Link className="secure-text-link" to="/cart">Back to cart</Link>
  </section></main>;
}
