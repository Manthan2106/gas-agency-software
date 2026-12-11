import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, MessageCircle, Send, X } from 'lucide-react';
import { askMonty, queryTopic, type AIReply } from '../ai';
import { imageFor, price, type MenuItem } from '../data';
import type { InquiryTopic } from '../whatsapp';
import { menuItems } from '../data';
import { useOperations } from '../operations';

type Message = { role: 'user' | 'assistant'; content: string; reply?: AIReply };
type Props = {
  open: boolean;
  source: string;
  onClose: () => void;
  onOrder: (item: MenuItem, source: string) => void;
  onHandoff: (topic: InquiryTopic) => void;
  track: (event: string, properties?: Record<string, unknown>) => void;
};

export default function Chat({ open, source, onClose, onOrder, onHandoff, track }: Props) {
  const { isAvailable } = useOperations();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const turns = useRef(0);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    track('ai_open', { source });
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = [...(panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), a[href]') ?? [])];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); if (previousFocus?.isConnected) previousFocus.focus(); };
  }, [open, source, onClose, track]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages]);

  function submit(text: string) {
    const query = text.trim().slice(0, 300);
    if (!query) return;
    setInput('');
    const result = askMonty(query, menuItems.filter(item => !isAvailable(item.id)).map(item => item.id));
    turns.current += 1;
    track('ai_query', { queryText: '[not stored for privacy]', intent: result.intent, turnNumber: turns.current });
    if (result.recommendations.length) track('ai_recommendation', {
      recommendationIds: result.recommendations.map(i => i.id), intent: result.intent, confidence: 1, turnNumber: turns.current,
    });
    if (result.unknown) track('ai_unknown_question', { queryText: queryTopic(query), intent: 'UNKNOWN' });
    setMessages(current => [...current, { role: 'user', content: query }, { role: 'assistant', content: result.answer, reply: result }]);
  }

  function onSubmit(e: FormEvent) { e.preventDefault(); submit(input); }
  if (!open) return null;

  return (
    <div className="chat-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="chat-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label="Ask Monty menu assistant">
        <header className="chat-head">
          <div className="chat-head-avatar"><MessageCircle size={23} /></div>
          <div><strong>Ask Monty</strong><small>Your menu sidekick · Demo assistant</small></div>
          <button className="icon-button chat-close" onClick={onClose} aria-label="Close assistant"><X size={22} /></button>
        </header>
        <div className="chat-messages" aria-live="polite">
          <div className="chat-bubble assistant">
            Hungry but not sure where to start? Tell me what you're in the mood for. I only use Monty's verified menu.
          </div>
          {messages.length === 0 && (
            <div className="chat-prompts">
              {["What should I try first?", "I want vegetarian", "Something under ₹300", "Do you deliver?"].map(text =>
                <button key={text} onClick={() => submit(text)}>{text} <ArrowRight size={15} /></button>)}
            </div>
          )}
          {messages.map((message, index) => (
            <div key={index} className={`chat-entry ${message.role}`}>
              <div className={`chat-bubble ${message.role}`}>{message.content}</div>
              {message.reply?.recommendations.map(item => (
                <div className="chat-product" key={item.id}>
                  <img src={imageFor(item)} alt={`${item.name} demo photograph`} />
                  <div><strong>{item.name}</strong><span>{price(item.price)}</span></div>
                  {!isAvailable(item.id) && <small className="menu-unavailable">Currently unavailable</small>}
                  <button disabled={!isAvailable(item.id)} onClick={() => { track('ai_recommendation_click', { productId: item.id, productName: item.name, action: 'order' }); onOrder(item, 'ai_chat'); }} aria-label={isAvailable(item.id) ? `Order ${item.name}` : `${item.name} currently unavailable`}><ArrowRight size={18} /></button>
                </div>
              ))}
              {message.reply?.handoff && <button className="chat-handoff" onClick={() => onHandoff(message.reply?.handoffTopic || 'general')}>Ask the team on WhatsApp <ArrowRight size={16} /></button>}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <form className="chat-input-wrap" onSubmit={onSubmit}>
          <label htmlFor="monty-question" className="sr-only">Ask Monty a question</label>
          <input id="monty-question" ref={inputRef} value={input} onChange={e => setInput(e.target.value)} maxLength={300} placeholder="What are you craving?" />
          <button type="submit" aria-label="Send question" disabled={!input.trim()}><Send size={20} /></button>
        </form>
        <small className="chat-disclaimer">Demo assistant. Allergen details are unavailable; ask our team for safety-critical information.</small>
      </aside>
    </div>
  );
}