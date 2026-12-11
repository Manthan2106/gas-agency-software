import montysRestaurantConfig from './montys/restaurant.config.ts';
import juniperCafeRestaurantConfig from './juniper-cafe/restaurant.config.ts';
import restaurantTemplateConfig from './_restaurant-template/restaurant.config.ts';
import type { RestaurantConfig } from '../src/platform/restaurant-config.ts';
import { DEFAULT_FEATURE_CONFIG, type FeatureConfig } from '../src/platform/feature-registry.ts';

const restaurantConfigs: Record<string, RestaurantConfig> = {
  montys: montysRestaurantConfig,
  'juniper-cafe': juniperCafeRestaurantConfig,
  'restaurant-template': restaurantTemplateConfig,
};
const menuOnlyDefaults: FeatureConfig = {
    modules: { ...DEFAULT_FEATURE_CONFIG.modules, store_management: false, store_analysis: false },
    features: {
      ...DEFAULT_FEATURE_CONFIG.features,
      'storefront.product_details': false,
      'storefront.cart': false,
      'storefront.checkout': false,
      'storefront.offers': false,
      'storefront.coupons': false,
      'storefront.coupon_verification': false,
      'storefront.ai_assistant': false,
      'storefront.whatsapp_handoff': false,
      'storefront.gallery': false,
      'storefront.faq': false,
      'storefront.locations': false,
      'storefront.contact': false,
      'operations.overview': false,
      'operations.manager_desk': false,
      'operations.kitchen_display': false,
      'operations.item_availability': false,
    },
};
const restaurantFeatureDefaults: Record<string, FeatureConfig> = {
  montys: structuredClone(DEFAULT_FEATURE_CONFIG),
  'juniper-cafe': structuredClone(menuOnlyDefaults),
  'restaurant-template': structuredClone(menuOnlyDefaults),
};

export function getRestaurantConfig(clientId: string): RestaurantConfig {
  const config = restaurantConfigs[clientId];
  if (!config) throw new Error(`Unknown restaurant client "${clientId}". Choose a registered deployment client.`);
  return config;
}

export function getRestaurantFeatureDefaults(clientId: string): FeatureConfig {
  const defaults = restaurantFeatureDefaults[clientId];
  if (!defaults) throw new Error(`Unknown restaurant client "${clientId}". Choose a registered deployment client.`);
  return structuredClone(defaults);
}

export const registeredRestaurantClients = Object.freeze(Object.keys(restaurantConfigs));
