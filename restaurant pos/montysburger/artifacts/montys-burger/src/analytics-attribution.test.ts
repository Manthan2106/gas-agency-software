import { describe, expect, it } from 'vitest';
import {
  classifyTrafficSource,
  normalizeAnalyticsPath,
  sanitizeGoogleAnalyticsProperties,
} from './analytics-attribution';

describe('privacy-safe traffic attribution', () => {
  it('classifies organic search and AI referrals without retaining search terms', () => {
    expect(classifyTrafficSource('https://www.google.com/search?q=private+words', 'https://montysburger.replit.app/'))
      .toBe('organic_search');
    expect(classifyTrafficSource('https://chatgpt.com/search?q=private+words', 'https://montysburger.replit.app/menu'))
      .toBe('ai_search_referral');
  });

  it('uses a small set of source categories for direct, social, and campaign visits', () => {
    expect(classifyTrafficSource('', 'https://montysburger.replit.app/')).toBe('direct');
    expect(classifyTrafficSource('https://www.instagram.com/montysindia/', 'https://montysburger.replit.app/'))
      .toBe('social_referral');
    expect(classifyTrafficSource('', 'https://montysburger.replit.app/?utm_source=google&utm_medium=cpc'))
      .toBe('paid_search');
    expect(classifyTrafficSource('', 'https://montysburger.replit.app/?utm_source=partner'))
      .toBe('campaign');
  });

  it('removes query strings and order tokens from recorded paths', () => {
    expect(normalizeAnalyticsPath('/menu?search=private+words&utm_source=google')).toBe('/menu');
    expect(normalizeAnalyticsPath('/order/MY-PRIVATE-TOKEN')).toBe('/order/:orderId');
  });

  it('forwards only bounded event fields and excludes text and simulated revenue', () => {
    expect(sanitizeGoogleAnalyticsProperties({
      source: 'hero_cta',
      page: '/menu?private=words',
      trafficSourceCategory: 'organic_search',
      queryText: 'private question',
      messagePreview: 'item notes',
      estimatedTotal: 399,
      productIds: ['MENU_ITEM_001'],
      resultCount: 3,
    })).toEqual({
      source: 'hero_cta',
      page: '/menu',
      trafficSourceCategory: 'organic_search',
      productIds: ['MENU_ITEM_001'],
      resultCount: 3,
    });
  });
});