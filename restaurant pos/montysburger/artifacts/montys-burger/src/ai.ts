import { getLiveMenu, type MenuItem, price } from './data';
import type { InquiryTopic } from './whatsapp';

export type AIReply = {
  answer: string;
  intent: string;
  recommendations: MenuItem[];
  unknown: boolean;
  handoff: boolean;
  handoffTopic?: InquiryTopic;
};

const describe = (i: MenuItem) => `${i.name} (${price(i.price)}) — ${i.description}`;
const reply = (intent: string, answer: string, recommendations: MenuItem[] = [], unknown = false, handoff = false, handoffTopic?: InquiryTopic): AIReply =>
  ({ intent, answer, recommendations, unknown, handoff, handoffTopic });

export function queryTopic(input: string): string {
  const q = input.toLowerCase();
  if (/\b(shakes?|milkshakes?|beverages?)\b/.test(q)) return 'Shakes / beverages';
  if (/\b(kids?|children)\b/.test(q)) return 'Kids menu';
  if (/\b(gluten|dairy|allerg)/.test(q)) return 'Dietary / allergen information';
  if (/\b(deliver|delivery)\b/.test(q)) return 'Delivery details';
  return 'Other question';
}

export function askMonty(input: string, unavailableIds: string[] = []): AIReply {
  const menuItems = getLiveMenu();
  const q = input.toLowerCase().trim();
  const unavailable = new Set(unavailableIds);
  if (!q) return reply('UNKNOWN', 'Tell me what you are in the mood for.');
  if (/\b(allerg|gluten|dairy|lactose|nut.free|celiac|intoleran)/.test(q)) {
    return reply('PRODUCT_INFO', "Allergen information is not available. For your safety, please contact us on WhatsApp for allergen queries.", [], true, true, 'allergen');
  }
  const normalized = q.replace(/[^a-z0-9]+/g, ' ').trim();
  const requestedUnavailable = menuItems.find(i => {
    if (!unavailable.has(i.id)) return false;
    const name = i.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const shortened = name.replace(/ burger$/, '');
    return normalized.includes(name) || (shortened.length >= 8 && normalized.includes(shortened)) ||
      (i.id === 'MENU_ITEM_003' && /\bpaneer\b/.test(q));
  });
  if (requestedUnavailable) {
    return reply('PRODUCT_INFO', `${requestedUnavailable.name} is currently unavailable in this demo. Would you like to try another option from the menu?`, [], false, false);
  }
  if (/\b(shake|milkshake|drink|beverage|kids meal|tikka|dessert|vegan)\b/.test(q)) {
    return reply('UNKNOWN', "I don't have verified information about that. You can browse our current menu or ask the team on WhatsApp.", [], true, true);
  }
  if (/\b(deliver|delivery|takeaway|dine.?in|order|pickup)\b/.test(q)) {
    return reply('ORDER_QUERY', 'We offer Dine In, Takeaway and Delivery in Vadodara. Message the team on WhatsApp to confirm availability and delivery details.', [], false, true, 'delivery');
  }
  if (/\b(where|location|address|hour|open|close|direction)\b/.test(q)) {
    return reply('LOCATION_QUERY', "We're in Vadodara, Gujarat. I don't have a verified street address or opening hours yet. Message us on WhatsApp for the latest details.", [], false, true, 'directions');
  }
  if (/\b(offer|discount|deal|promotion|combo)\b/.test(q)) {
    return reply('OFFER_QUERY', "I don't have a verified current offer to share. Please check with the team on WhatsApp.", [], false, true, 'offers');
  }

  const maxMatch = q.match(/(?:under|below|less than|within|upto|up to|<)\s*(?:rs\.?|₹|inr)?\s*(\d+)|(?:rs\.?|₹|inr)\s*(\d+)\s*(?:or less|or under)/);
  const maxPrice = maxMatch ? Number(maxMatch[1] || maxMatch[2]) : null;
  const veg = /\b(veg|vegetarian|paneer)\b/.test(q) && !/\b(non.?veg)\b/.test(q);
  const chicken = /\b(chicken|non.?veg)\b/.test(q);
  const fries = /\b(fries|peri peri|salted)\b/.test(q);
  const periPeri = /\bperi[\s-]*peri\b/.test(q);
  const salted = /\bsalted\b/.test(q);
  const dip = /\b(dip|sauce)\b/.test(q);
  const spicy = /\b(spicy|spice|hot)\b/.test(q);
  const double = /\b(double|biggest|premium|two patties)\b/.test(q);

  let options = menuItems.filter(i => i.available !== false && !unavailable.has(i.id));
  if (veg) options = options.filter(i => i.id === 'MENU_ITEM_003' || i.category === 'cat-fries');
  if (chicken) options = options.filter(i => i.id === 'MENU_ITEM_001' || i.id === 'MENU_ITEM_002');
  if (fries) options = options.filter(i => i.category === 'cat-fries');
  if (periPeri) options = options.filter(i => i.tags.includes('peri peri'));
  if (salted) options = options.filter(i => i.tags.includes('salted'));
  if (dip) options = options.filter(i => i.category === 'cat-add-ons');
  if (maxPrice !== null) options = options.filter(i => i.price <= maxPrice);

  if (maxPrice !== null || veg || chicken || fries || dip || spicy || double) {
    if (spicy && veg && !fries) return reply('SPICE_QUERY', "I can't confirm the spice level of a vegetarian burger from the verified menu. Please ask the team on WhatsApp about heat and ingredients.", [], false, true, 'general');
    let chosen: MenuItem[];
    if (double) chosen = options.filter(i => i.id === 'MENU_ITEM_002');
    else if (chicken) chosen = options.filter(i => i.category === 'cat-burgers');
    else if (spicy && maxPrice !== null && !veg && !fries) chosen = options.filter(i => i.id === 'MENU_ITEM_001');
    else if (spicy && !veg && !fries && maxPrice === null) chosen = options.filter(i => i.id === 'MENU_ITEM_007');
    else if (fries || dip) chosen = options.slice(0, 3);
    else chosen = options.filter(i => i.category === 'cat-burgers').slice(0, 2);
    if (!chosen.length && maxPrice !== null && !chicken && !double && !spicy && !/\bburger\b/.test(q)) {
      chosen = (options.some(i => i.category === 'cat-fries') ? options.filter(i => i.category === 'cat-fries') : options).slice(0, 2);
    }
    if (!chosen.length) return reply('PRODUCT_FILTER', "I couldn't find a verified menu match for that. Have a look at the full menu or ask the team on WhatsApp.", [], false, true);
    const caveat = spicy ? " Exact spice levels aren't verified, so please check with the team if heat matters to you." : '';
    const intent = veg ? 'DIETARY_QUERY' : maxPrice !== null ? 'PRICE_QUERY' : spicy ? 'SPICE_QUERY' : 'PRODUCT_FILTER';
    const framing = spicy ? `I can match the menu and budget, but cannot confirm the heat: ` : `Here ${chosen.length === 1 ? 'is a match' : 'are a few options'}: `;
    return reply(intent, `${framing}${chosen.map(describe).join('  ')}${caveat}`, chosen);
  }
  if (/\b(try|recommend|suggest|first|best|what should|get|burger)\b/.test(q)) {
    const chosen = options.find(i => i.id === 'MENU_ITEM_001') || options.find(i => i.category === 'cat-burgers');
    if (!chosen) return reply('PRODUCT_RECOMMENDATION', "Our burgers are currently unavailable in this demo. Please check the menu for other choices.", [], false, false);
    return reply('PRODUCT_RECOMMENDATION', `Start with the ${describe(chosen)} Want to make it an order?`, [chosen]);
  }
  return reply('UNKNOWN', "I don't have an answer for that yet. I can help you choose from our menu, or connect you with the team on WhatsApp.", [], true, true);
}