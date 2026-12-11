import { phone, type MenuItem } from './data';

export type OrderLine = { item: MenuItem; quantity: number };
export type InquiryTopic = 'general' | 'allergen' | 'directions' | 'delivery' | 'offers';

export function orderMessage(lines: OrderLine[], fromAI = false, topic: InquiryTopic = 'general'): string {
  const intro = fromAI
    ? "Hi Monty's! 🍔\nI was chatting with your AI assistant and it recommended:\n"
    : "Hi Monty's! 🍔\n\nI'd like to order:\n";
  if (!lines.length) {
    const topics: Record<InquiryTopic, string> = {
      general: "I'd like to ask about ordering. Please confirm availability and delivery details.",
      allergen: "I need verified allergen information before ordering. Please help me check ingredients and cross-contact for the item I'm interested in.",
      directions: "Could you please share the verified address and directions to Monty's in Vadodara, along with current opening hours?",
      delivery: "Could you please confirm delivery availability, the areas you serve, and how to place an order?",
      offers: "Could you please tell me if there are any current confirmed offers?",
    };
    return `Hi Monty's! 🍔\n${topics[topic]}\nThank you!`;
  }
  const items = lines.map(({ item, quantity }) => `• ${item.name} × ${quantity} — ₹${item.price * quantity}`).join('\n');
  const total = lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  return `${intro}${items}\n\nEstimated total: ₹${total}\n\nPlease confirm availability and delivery details.\nThank you!`;
}

export function whatsappUrl(message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}