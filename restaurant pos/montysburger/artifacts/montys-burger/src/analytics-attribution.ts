export type TrafficSourceCategory =
  | 'direct'
  | 'organic_search'
  | 'ai_search_referral'
  | 'paid_search'
  | 'paid_social'
  | 'paid_campaign'
  | 'social_referral'
  | 'referral'
  | 'campaign';

export type SessionAttribution = {
  trafficSourceCategory: TrafficSourceCategory;
  landingPage: string;
};

const attributionKey = 'montys-demo-attribution-v1';
const trafficSourceCategories = new Set<TrafficSourceCategory>([
  'direct',
  'organic_search',
  'ai_search_referral',
  'paid_search',
  'paid_social',
  'paid_campaign',
  'social_referral',
  'referral',
  'campaign',
]);

const searchDomains = ['google.com', 'bing.com', 'yahoo.com', 'duckduckgo.com', 'ecosia.org', 'brave.com', 'baidu.com'];
const aiDomains = ['chatgpt.com', 'openai.com', 'gemini.google.com', 'copilot.microsoft.com', 'perplexity.ai', 'claude.ai'];
const socialDomains = ['facebook.com', 'instagram.com', 'threads.net', 'tiktok.com', 'youtube.com', 'x.com', 'twitter.com', 'linkedin.com'];

function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function normalizeSourceHost(value: string): string {
  const candidate = value.includes('://') ? value : `https://${value}`;
  try { return new URL(candidate).hostname.toLowerCase().replace(/^www\./, ''); }
  catch { return value.toLowerCase().replace(/^www\./, '').split('/')[0]; }
}

function categoryForSource(value: string): TrafficSourceCategory | null {
  const host = normalizeSourceHost(value);
  const brand = host.split('.')[0];
  if (aiDomains.some((domain) => matchesDomain(host, domain))
    || ['chatgpt', 'openai', 'gemini', 'copilot', 'perplexity', 'claude'].includes(brand)) return 'ai_search_referral';
  if (searchDomains.some((domain) => matchesDomain(host, domain))
    || ['google', 'bing', 'yahoo', 'duckduckgo', 'ecosia', 'brave', 'baidu'].includes(brand)) return 'organic_search';
  if (socialDomains.some((domain) => matchesDomain(host, domain))
    || ['facebook', 'instagram', 'threads', 'tiktok', 'youtube', 'twitter', 'linkedin'].includes(brand)) return 'social_referral';
  return null;
}

function isPaidMedium(medium: string): boolean {
  return /^(paid|cpc|ppc|display|paid-search|paid_social|paid-social)$/.test(medium);
}

export function normalizeAnalyticsPath(pathname: string): string {
  const path = pathname.split(/[?#]/, 1)[0] || '/';
  if (/^\/order\/[^/]+\/?$/i.test(path)) return '/order/:orderId';
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return normalized.length > 1 ? normalized.replace(/\/+$/, '') : '/';
}

export function classifyTrafficSource(referrer: string, pageUrl: string): TrafficSourceCategory {
  let currentUrl: URL;
  try { currentUrl = new URL(pageUrl, 'https://montysburger.invalid'); }
  catch { return 'direct'; }

  const campaignSource = currentUrl.searchParams.get('utm_source') || '';
  const campaignMedium = (currentUrl.searchParams.get('utm_medium') || '').toLowerCase();
  if (campaignSource || campaignMedium) {
    const campaignCategory = categoryForSource(campaignSource);
    if (isPaidMedium(campaignMedium)) {
      if (campaignCategory === 'organic_search') return 'paid_search';
      if (campaignCategory === 'social_referral') return 'paid_social';
      return 'paid_campaign';
    }
    if (campaignCategory) return campaignCategory;
    return campaignMedium === 'organic' ? 'organic_search' : 'campaign';
  }

  if (!referrer.trim()) return 'direct';
  try {
    const referrerUrl = new URL(referrer);
    if (referrerUrl.origin === currentUrl.origin) return 'direct';
    return categoryForSource(referrerUrl.hostname) || 'referral';
  } catch {
    return 'direct';
  }
}

export function getSessionAttribution(): SessionAttribution {
  const landingPage = normalizeAnalyticsPath(window.location.pathname);
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(attributionKey) || 'null');
    if (stored && typeof stored === 'object') {
      const candidate = stored as Partial<SessionAttribution>;
      if (candidate.trafficSourceCategory && trafficSourceCategories.has(candidate.trafficSourceCategory)
        && typeof candidate.landingPage === 'string') {
        return {
          trafficSourceCategory: candidate.trafficSourceCategory,
          landingPage: normalizeAnalyticsPath(candidate.landingPage),
        };
      }
    }
  } catch { /* use the current session's referrer classification */ }

  const attribution: SessionAttribution = {
    trafficSourceCategory: classifyTrafficSource(document.referrer, window.location.href),
    landingPage,
  };
  try { sessionStorage.setItem(attributionKey, JSON.stringify(attribution)); }
  catch { /* attribution can still be used for this page view */ }
  return attribution;
}

const safeStringKeys = new Set([
  'page',
  'referrerPage',
  'landingPage',
  'trafficSourceCategory',
  'pageTitle',
  'source',
  'sourceSection',
  'category',
  'ctaType',
  'interactionType',
  'filterType',
  'filterValue',
  'handoffType',
  'city',
  'productId',
  'offerId',
  'locationId',
]);
const safeNumberKeys = new Set(['position', 'resultCount', 'conversationLength', 'quantity', 'itemCount']);
const safeArrayKeys = new Set(['productIds', 'productContext']);

function safeAnalyticsToken(value: string): boolean {
  return /^[a-z][a-z0-9_-]{0,47}$/i.test(value);
}

export function sanitizeGoogleAnalyticsProperties(properties: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (safeStringKeys.has(key) && typeof value === 'string') {
      if (key === 'page' || key === 'referrerPage' || key === 'landingPage') {
        safe[key] = normalizeAnalyticsPath(value);
      } else if (key === 'trafficSourceCategory' && trafficSourceCategories.has(value as TrafficSourceCategory)) {
        safe[key] = value;
      } else if (key === 'pageTitle') {
        safe[key] = value.slice(0, 120);
      } else if (safeAnalyticsToken(value)) {
        safe[key] = value;
      }
    } else if (safeNumberKeys.has(key) && typeof value === 'number' && Number.isFinite(value)) {
      safe[key] = value;
    } else if (safeArrayKeys.has(key) && Array.isArray(value)
      && value.every((entry) => typeof entry === 'string' && /^[A-Z0-9_-]{1,48}$/.test(entry))) {
      safe[key] = value.slice(0, 20);
    }
  }
  return safe;
}