import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Minus, Plus, X } from 'lucide-react';
import { price, type MenuItem } from '../data';
import { orderMessage, whatsappUrl, type InquiryTopic, type OrderLine } from '../whatsapp';
import { useOperations } from '../operations';
import ProductMedia from './ProductMedia';

type Props = {
  item: MenuItem | null;
  source: string;
  topic: InquiryTopic;
  onClose: () => void;
  onConfirm: (lines: OrderLine[]) => void;
};

export default function OrderReview({ item, source, topic, onClose, onConfirm }: Props) {
  const { isAvailable } = useOperations();
  const available = !item || isAvailable(item.id);
  const [quantity, setQuantity] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLElement>(null);
  const lines = item ? [{ item, quantity }] : [];
  const message = orderMessage(lines, source === 'ai_chat', topic);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = [...(modalRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), textarea, a[href]') ?? [])];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKeyDown); document.body.style.overflow = previous; if (previousFocus?.isConnected) previousFocus.focus(); };
  }, [onClose]);
  return (
    <div className="modal-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="order-modal" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="review-title">
        <div className="modal-top">
          <span className="eyebrow">ONE LAST LOOK</span>
          <button ref={closeRef} className="icon-button" onClick={onClose} aria-label="Close order review"><X size={22} /></button>
        </div>
        <h2 id="review-title">{item ? <>Ready to <em>smash?</em></> : <>Ready to <em>ask?</em></>}</h2>
        <p>Review your message before continuing. WhatsApp will open in a new tab; nothing is sent automatically.</p>
        {item ? (
          <div className="order-line">
            <ProductMedia item={item} />
            <div><strong>{item.name}</strong><span>{price(item.price)} each</span></div>
            <div className="quantity">
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label="Decrease quantity"><Minus size={15} /></button>
              <span aria-label={`${quantity} items`}>{quantity}</span>
              <button onClick={() => setQuantity(q => Math.min(10, q + 1))} disabled={quantity >= 10} aria-label="Increase quantity"><Plus size={15} /></button>
            </div>
          </div>
        ) : <div className="order-empty">The message below is a draft. Review it, then continue to WhatsApp if you want to ask the team.</div>}
        {item && <div className="order-total"><span>Estimated total</span><strong>{price(item.price * quantity)}</strong></div>}
        <label className="message-label" htmlFor="message-preview">Your prefilled message</label>
        <textarea id="message-preview" readOnly rows={item ? 7 : 4} value={message} />
        {available ? <a className="btn btn-gold order-continue" href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer" onClick={() => { onConfirm(lines); onClose(); }}>
          Continue on WhatsApp <ArrowUpRight size={19} />
        </a> : <p className="menu-unavailable" role="status">Currently unavailable. This item cannot be sent as an order-intent draft. You can ask the team through the general WhatsApp link.</p>}
        <small>Availability, final price and delivery details are confirmed by the team.</small>
      </section>
    </div>
  );
}