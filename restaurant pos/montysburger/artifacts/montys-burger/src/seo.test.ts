import { describe, expect, it } from 'vitest';
import { resolvePageSeo, structuredDataForPage } from './seo';

describe('route SEO metadata', () => {
  it('keeps confirmed public routes indexable and demo/order routes out of the index', () => {
    expect(resolvePageSeo('/').indexable).toBe(true);
    expect(resolvePageSeo('/menu/').pathname).toBe('/menu');
    expect(resolvePageSeo('/offers').robots).toBe('noindex,follow');
    expect(resolvePageSeo('/gallery').robots).toBe('noindex,follow');
    expect(resolvePageSeo('/cart').robots).toBe('noindex,nofollow');
    expect(resolvePageSeo('/owner-demo').indexable).toBe(false);
    expect(resolvePageSeo('/order/private-token').indexable).toBe(false);
  });

  it('provides FAQ and menu schema without presenting an unconfirmed price as an offer', () => {
    const faqGraph = structuredDataForPage(resolvePageSeo('/faq'))?.['@graph'] as Array<Record<string, unknown>>;
    expect(faqGraph.some((entry) => entry['@type'] === 'FAQPage')).toBe(true);

    const productGraph = structuredDataForPage(resolvePageSeo('/menu/double-smash-burger'))?.['@graph'] as Array<Record<string, unknown>>;
    const product = productGraph.find((entry) => entry['@type'] === 'Product');
    expect(product).toBeDefined();
    expect(product).not.toHaveProperty('offers');
  });
});