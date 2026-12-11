import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  getSessionAttribution,
  normalizeAnalyticsPath,
  sanitizeGoogleAnalyticsProperties,
} from './analytics-attribution';

declare global {
  interface Window {
    gtag?: (command: string, eventName: string, parameters?: Record<string, unknown>) => void;
  }
}

export type EventRecord = {
  id: string;
  event: string;
  sessionId: string;
  properties: Record<string, unknown>;
  timestamp: string;
  device: string;
  page: string;
  isDemo: true;
};

type AnalyticsContextValue = {
  events: EventRecord[];
  track: (event: string, properties?: Record<string, unknown>) => void;
  clearEvents: () => void;
  sessionId: string;
};
const AnalyticsContext = createContext<AnalyticsContextValue | null>(null);
const key = 'montys-demo-events-v1';
const resetKey = 'montys-demo-analytics-reset-v1';
const sessionKey = 'montys-demo-session-v1';
const channelName = 'montys-demo-analytics-v1';

function readResetAt(): string {
  try { return localStorage.getItem(resetKey) || ''; } catch { return ''; }
}

function readEvents(): EventRecord[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(parsed)) return [];
    const resetAt = readResetAt();
    return parsed.filter((record): record is EventRecord => record && typeof record === 'object' && typeof record.id === 'string')
      .filter(record => !resetAt || typeof record.timestamp !== 'string' || record.timestamp >= resetAt)
      .map(record => {
        const properties = { ...record.properties };
        // Redact free-text values recorded by older versions of this demo.
        if ('queryText' in properties) properties.queryText = '[not stored for privacy]';
        if ('query' in properties) properties.query = '[not stored for privacy]';
        return { ...record, properties };
      });
  }
  catch { return []; }
}
export function mergeEvents(...groups: EventRecord[][]): EventRecord[] {
  const byId = new Map<string, EventRecord>();
  for (const group of groups) for (const record of group) byId.set(record.id, record);
  return [...byId.values()].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id)).slice(0, 200);
}
function sameEvents(a: EventRecord[], b: EventRecord[]): boolean {
  return a.length === b.length && a.every((record, index) => record.id === b[index].id);
}
function getSessionId(): string {
  let id = sessionStorage.getItem(sessionKey);
  if (!id) {
    id = `sess_${crypto.randomUUID().slice(0, 12)}`;
    sessionStorage.setItem(sessionKey, id);
  }
  return id;
}
function redact(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.slice(0, 180).replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[email removed]')
    .replace(/(?:\+?\d[\d\s-]{8,}\d)/g, '[number removed]');
}

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<EventRecord[]>(readEvents);
  const eventsRef = useRef(events);
  const resetAtRef = useRef(readResetAt());
  const [sessionId] = useState(getSessionId);
  const channel = useMemo(() => typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channelName) : null, []);

  const mergeIncoming = useCallback((incoming: EventRecord[]) => {
    const resetAt = readResetAt();
    if (resetAt > resetAtRef.current) resetAtRef.current = resetAt;
    const stored = readEvents();
    const eligible = (records: EventRecord[]) => records.filter(record => !resetAtRef.current || record.timestamp >= resetAtRef.current);
    const next = mergeEvents(eligible(eventsRef.current), stored, eligible(incoming));
    if (!sameEvents(eventsRef.current, next)) {
      eventsRef.current = next;
      setEvents(next);
    }
    if (!sameEvents(stored, next)) {
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* in-memory events remain available */ }
    }
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent<EventRecord | { kind: 'reset'; resetAt: string }>) => {
      if (event.data && 'kind' in event.data && event.data.kind === 'reset') {
        if (event.data.resetAt > resetAtRef.current) resetAtRef.current = event.data.resetAt;
        mergeIncoming([]);
      } else if (event.data && 'id' in event.data && typeof event.data.id === 'string') {
        mergeIncoming([event.data]);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === resetKey) {
        resetAtRef.current = readResetAt();
        mergeIncoming([]);
      } else if (event.key === key) mergeIncoming(readEvents());
    };
    channel?.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);
    return () => { channel?.removeEventListener('message', onMessage); channel?.close(); window.removeEventListener('storage', onStorage); };
  }, [channel, mergeIncoming]);

  const clearEvents = useCallback(() => {
    const resetAt = new Date().toISOString();
    resetAtRef.current = resetAt;
    eventsRef.current = [];
    setEvents([]);
    try {
      localStorage.setItem(resetKey, resetAt);
      localStorage.setItem(key, '[]');
    } catch { /* the in-memory event list is still cleared */ }
    channel?.postMessage({ kind: 'reset', resetAt });
  }, [channel]);

  const track = useCallback((event: string, properties: Record<string, unknown> = {}) => {
    const sanitized = Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, redact(v)]));
    const pageProperties = event === 'page_view'
      ? { ...sanitized, ...getSessionAttribution() }
      : sanitized;
    const record: EventRecord = {
      id: crypto.randomUUID(), event, sessionId, properties: pageProperties,
      timestamp: new Date().toISOString(),
      device: window.innerWidth < 768 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop',
      page: normalizeAnalyticsPath(window.location.pathname), isDemo: true,
    };
    mergeIncoming([record]);
    channel?.postMessage(record);

    // Forward only bounded, non-sensitive fields when the business owner has
    // configured a GA4 gtag. The app does not load a tracker or send raw text.
    if (typeof window.gtag === 'function') {
      const gaEventName = event === 'page_view'
        ? 'page_view'
        : `montys_${event.toLowerCase().replace(/[^a-z0-9_]/g, '_')}`;
      const gaProperties: Record<string, unknown> = {
        ...sanitizeGoogleAnalyticsProperties(pageProperties),
        is_demo: true,
      };
      if (event === 'page_view') {
        const path = normalizeAnalyticsPath(window.location.pathname);
        gaProperties.page_location = `${window.location.origin}${path}`;
        gaProperties.page_path = path;
        gaProperties.page_title = String(pageProperties.pageTitle || document.title).slice(0, 120);
      }
      try { window.gtag('event', gaEventName, gaProperties); } catch { /* optional forwarding must not affect the app */ }
    }
  }, [sessionId, channel, mergeIncoming]);

  return <AnalyticsContext.Provider value={{ events, track, clearEvents, sessionId }}>{children}</AnalyticsContext.Provider>;
}

export function useAnalytics() {
  const value = useContext(AnalyticsContext);
  if (!value) throw new Error('AnalyticsProvider is required');
  return value;
}