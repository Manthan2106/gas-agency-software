import { describe, expect, it } from 'vitest';
import { askMonty, queryTopic } from './ai';
import { mergeEvents, type EventRecord } from './analytics';
import { menuItems, phone } from './data';
import { orderMessage, whatsappUrl } from './whatsapp';

describe('verified menu assistant', () => {
  it('grounds price recommendations in menu prices', () => {
    const response = askMonty('Something under ₹300');
    expect(response.recommendations.map(i => i.name)).toEqual(['Paneer Burger']);
    expect(response.recommendations.every(i => i.price <= 300)).toBe(true);
  });

  it('does not present unknown heat as verified', () => {
    const response = askMonty('spicy and under ₹350');
    expect(response.recommendations.map(i => i.name)).toEqual(['Chicken Smash Burger']);
    expect(response.answer).toMatch(/cannot confirm the heat/i);
    expect(response.answer).toMatch(/spice levels aren't verified/i);
  });

  it('uses the requested fries seasoning only', () => {
    expect(askMonty('peri peri fries').recommendations.map(i => i.id)).toEqual(['MENU_ITEM_007', 'MENU_ITEM_009']);
    expect(askMonty('salted fries').recommendations.map(i => i.id)).toEqual(['MENU_ITEM_006', 'MENU_ITEM_008']);
  });

  it('refuses an unsupported vegetarian spice claim or a double burger below its price', () => {
    expect(askMonty('spicy vegetarian burger').recommendations).toEqual([]);
    expect(askMonty('double burger under ₹350').recommendations).toEqual([]);
    expect(askMonty('burger under ₹200').recommendations).toEqual([]);
  });

  it('does not invent allergens, drinks, or an address', () => {
    const allergen = askMonty('Does your burger contain gluten?');
    expect(allergen.recommendations).toEqual([]);
    expect(allergen.handoffTopic).toBe('allergen');
    expect(askMonty('What milkshakes do you have?').recommendations).toEqual([]);
    expect(askMonty('What is your street address?').handoffTopic).toBe('directions');
    expect(queryTopic('What milkshakes do you have?')).toBe('Shakes / beverages');
  });

  it('returns only supplied menu items', () => {
    for (const question of ['chicken burger', 'vegetarian', 'fries', 'double smash', 'what should I try first?', 'under ₹200']) {
      for (const recommendation of askMonty(question).recommendations) {
        expect(menuItems.find(item => item.id === recommendation.id)).toEqual(recommendation);
      }
    }
  });
});

describe('reviewed WhatsApp handoff', () => {
  it('preserves the topic of an unselected-item inquiry', () => {
    expect(orderMessage([], true, 'allergen')).toMatch(/verified allergen information/);
    expect(orderMessage([], true, 'directions')).toMatch(/verified address and directions/);
    expect(orderMessage([], true, 'delivery')).toMatch(/delivery availability/);
    expect(orderMessage([], true, 'offers')).toMatch(/current confirmed offers/);
    expect(orderMessage([], true, 'allergen')).not.toMatch(/I'd like to order:/);
  });

  it('computes a quantity total using exact menu prices and URL-encodes the draft', () => {
    const item = menuItems[0];
    const message = orderMessage([{ item, quantity: 2 }], true);
    expect(message).toContain(`₹${item.price * 2}`);
    const url = new URL(whatsappUrl(message));
    expect(url.origin).toBe('https://wa.me');
    expect(url.pathname).toBe(`/${phone}`);
    expect(url.searchParams.get('text')).toBe(message);
  });
});

describe('browser-local analytics synchronization', () => {
  it('recovers two simultaneous tab events by ID even after one stored array overwrites the other', () => {
    const base = {
      sessionId: 'anonymous', properties: {}, timestamp: '2026-09-25T08:00:00.000Z',
      device: 'desktop', page: '/', isDemo: true as const,
    };
    const customer: EventRecord = { ...base, id: 'customer-tab', event: 'menu_view' };
    const dashboard: EventRecord = { ...base, id: 'dashboard-tab', event: 'page_view' };
    const lostCustomerWrite = [dashboard];
    const restored = mergeEvents([customer], lostCustomerWrite, [dashboard]);
    expect(restored.map(event => event.id).sort()).toEqual(['customer-tab', 'dashboard-tab']);
    expect(mergeEvents(restored, [customer])).toHaveLength(2);
  });
});