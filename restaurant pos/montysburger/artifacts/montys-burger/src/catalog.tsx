import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { menuItems, updateLiveMenu } from './data';
import { api, type CatalogData } from './catalog-types';

type Catalog = CatalogData & { error: string; loaded: boolean; demo: boolean; refresh: () => Promise<void> };
const Context = createContext<Catalog | null>(null);
export function CatalogProvider({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const demo = new URLSearchParams(search).get('demo') === '1' || /^\/(owner|manager|kitchen)-demo/.test(pathname);
  const [data, setData] = useState<CatalogData>({ products: menuItems, slides: [] });
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  async function refresh() {
    try {
      const next = await api<CatalogData>('/api/catalog');
      updateLiveMenu(demo ? menuItems : next.products);
      setData(next); setLoaded(true); setError('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Live menu could not be refreshed.'); }
  }
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 15000);
    const visible = () => { if (!document.hidden) void refresh(); };
    window.addEventListener('focus', visible);
    document.addEventListener('visibilitychange', visible);
    return () => { clearInterval(timer); window.removeEventListener('focus', visible); document.removeEventListener('visibilitychange', visible); };
  }, [demo]);
  useEffect(() => { updateLiveMenu(demo ? menuItems : data.products); }, [data.products, demo]);
  return <Context.Provider value={{ ...data, products: demo ? menuItems : data.products, slides: demo ? [] : data.slides, error, loaded, demo, refresh }}>{children}</Context.Provider>;
}
export function useCatalog() {
  const context = useContext(Context);
  if (!context) throw new Error('CatalogProvider is required.');
  return context;
}
