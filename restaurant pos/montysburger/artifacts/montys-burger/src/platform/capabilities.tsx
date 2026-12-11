import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../catalog-types';
import { getEffectiveFeatures, type FeatureKey, type FeatureConfig, type ModuleKey } from './feature-registry';
import { getRestaurantConfig, getRestaurantFeatureDefaults } from '../../clients/restaurant-registry';
import type { RestaurantConfig } from './restaurant-config';

type CapabilitySnapshot = {
  restaurant: RestaurantConfig;
  modules: FeatureConfig['modules'];
  features: Record<FeatureKey, boolean>;
  version: number;
  updatedAt: string | null;
};

type CapabilitiesContextValue = CapabilitySnapshot & {
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  isEnabled: (key: FeatureKey) => boolean;
  isModuleEnabled: (key: ModuleKey) => boolean;
};

const restaurantClientId = import.meta.env.VITE_RESTAURANT_CLIENT || 'montys';
const fallbackConfig = getRestaurantFeatureDefaults(restaurantClientId);
const fallbackSnapshot: CapabilitySnapshot = {
  restaurant: getRestaurantConfig(restaurantClientId),
  modules: fallbackConfig.modules,
  features: getEffectiveFeatures(fallbackConfig),
  version: 0,
  updatedAt: null,
};

const CapabilitiesContext = createContext<CapabilitiesContextValue | null>(null);

export function CapabilitiesProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState(fallbackSnapshot);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const next = await api<CapabilitySnapshot>('/api/platform/public-config');
      setSnapshot(next);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Feature settings could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    const root = document.documentElement;
    const branding = snapshot.restaurant.branding;
    root.style.setProperty('--maroon', branding.primaryColor);
    root.style.setProperty('--maroon-dark', branding.primaryDarkColor);
    root.style.setProperty('--gold', branding.accentColor);
    root.style.setProperty('--cream', branding.backgroundColor);
    root.style.setProperty('--ink', branding.foregroundColor);
    root.style.setProperty('--restaurant-font-display', branding.displayFont);
    root.style.setProperty('--restaurant-font-body', branding.bodyFont);
    return () => {
      for (const property of ['--maroon', '--maroon-dark', '--gold', '--cream', '--ink', '--restaurant-font-display', '--restaurant-font-body']) root.style.removeProperty(property);
    };
  }, [snapshot.restaurant.branding]);

  const value = useMemo<CapabilitiesContextValue>(() => ({
    ...snapshot,
    loading,
    error,
    refresh,
    isEnabled: key => snapshot.features[key] === true,
    isModuleEnabled: key => snapshot.modules[key] === true,
  }), [snapshot, loading, error, refresh]);

  return <CapabilitiesContext.Provider value={value}>{children}</CapabilitiesContext.Provider>;
}

export function useCapabilities() {
  const value = useContext(CapabilitiesContext);
  if (!value) throw new Error('useCapabilities must be used inside CapabilitiesProvider.');
  return value;
}
