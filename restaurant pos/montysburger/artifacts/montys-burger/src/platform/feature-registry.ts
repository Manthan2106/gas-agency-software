export const MODULE_REGISTRY = [
  { key: 'customer_experience', label: 'Customer Website', description: 'Public storefront, menu, and ordering tools.' },
  { key: 'operations', label: 'Operations Dashboard (ODS)', description: 'Owner, Manager, and Kitchen screens share the browser-local order workflow in this build.', locked: true, lockedReason: 'The Operations module cannot be disabled until Owner, Manager, and Kitchen workflows are separated from the shared demo order pipeline.' },
  { key: 'store_management', label: 'Store Management', description: 'Inventory, finance, and invoice tools.' },
  { key: 'store_analysis', label: 'Store Analysis', description: 'Traffic, order, inventory, and financial analysis.' },
  { key: 'integrations', label: 'Integrations', description: 'External services connected to this restaurant.', locked: true },
] as const;

export type ModuleKey = (typeof MODULE_REGISTRY)[number]['key'];
export type ModuleDefinition = { key: ModuleKey; label: string; description: string; locked?: boolean; lockedReason?: string };
export type FeatureStatus = 'live' | 'browser_demo' | 'unavailable';
export type FeatureDefinition = {
  key: string;
  module: ModuleKey;
  label: string;
  description: string;
  status: FeatureStatus;
  defaultEnabled: boolean;
  locked?: boolean;
  lockedReason?: string;
  dependencies?: readonly string[];
};

export const FEATURE_REGISTRY = [
  { key: 'storefront.menu', module: 'customer_experience', label: 'Public menu', description: 'Browse the current product catalog.', status: 'live', defaultEnabled: true },
  { key: 'storefront.product_details', module: 'customer_experience', label: 'Product details', description: 'Show product pages and descriptions.', status: 'live', defaultEnabled: true, dependencies: ['storefront.menu'] },
  { key: 'storefront.cart', module: 'customer_experience', label: 'Shopping cart', description: 'Build an order before handing off to the restaurant.', status: 'browser_demo', defaultEnabled: true, dependencies: ['storefront.menu'] },
  { key: 'storefront.checkout', module: 'customer_experience', label: 'Checkout and order tracking', description: 'Checkout and tracking are browser-local demonstrations, not shared production orders.', status: 'browser_demo', defaultEnabled: true, dependencies: ['storefront.cart'] },
  { key: 'storefront.offers', module: 'customer_experience', label: 'Offers page', description: 'Display current promotions.', status: 'live', defaultEnabled: true },
  { key: 'storefront.coupons', module: 'customer_experience', label: 'Promo codes and coupon claims', description: 'Apply promo codes and create one-time coupon claims.', status: 'live', defaultEnabled: true, dependencies: ['storefront.cart'] },
  { key: 'storefront.coupon_verification', module: 'customer_experience', label: 'Owner coupon verification', description: 'Verify and redeem a one-time claim while signed in as an owner.', status: 'live', defaultEnabled: true, dependencies: ['storefront.coupons'] },
  { key: 'storefront.ai_assistant', module: 'customer_experience', label: 'Menu assistant', description: 'Answer menu questions and guide customers through the menu.', status: 'live', defaultEnabled: true },
  { key: 'storefront.whatsapp_handoff', module: 'customer_experience', label: 'WhatsApp order handoff', description: 'Open a customer-prepared order message in WhatsApp; this does not use the WhatsApp Business API.', status: 'live', defaultEnabled: true, dependencies: ['storefront.menu'] },
  { key: 'storefront.gallery', module: 'customer_experience', label: 'Gallery', description: 'Show restaurant and product imagery.', status: 'live', defaultEnabled: true },
  { key: 'storefront.faq', module: 'customer_experience', label: 'FAQs', description: 'Display frequently asked questions.', status: 'live', defaultEnabled: true },
  { key: 'storefront.locations', module: 'customer_experience', label: 'Locations', description: 'Display restaurant location information.', status: 'live', defaultEnabled: true },
  { key: 'storefront.contact', module: 'customer_experience', label: 'Contact page', description: 'Display restaurant contact options.', status: 'live', defaultEnabled: true },

  { key: 'operations.overview', module: 'operations', label: 'ODS overview', description: 'Restaurant overview and navigation.', status: 'browser_demo', defaultEnabled: true },
  { key: 'operations.manager_desk', module: 'operations', label: 'Manager Desk (MDS)', description: 'Illustrative order and shift-management workflow.', status: 'browser_demo', defaultEnabled: true, locked: true, lockedReason: 'Manager Desk is required by the shared browser-local order pipeline; disabling it could strand orders.' },
  { key: 'operations.kitchen_display', module: 'operations', label: 'Kitchen Display (KDS)', description: 'Illustrative kitchen queue and preparation workflow.', status: 'browser_demo', defaultEnabled: true, locked: true, lockedReason: 'Kitchen Display is required by the shared browser-local order pipeline; active order state is not server-backed.' },
  { key: 'operations.live_content', module: 'operations', label: 'Live menu and offers manager', description: 'Manage shared catalog content through the protected owner API.', status: 'live', defaultEnabled: true },
  { key: 'operations.item_availability', module: 'operations', label: 'Item availability', description: 'Availability controls currently use browser-local demo state.', status: 'browser_demo', defaultEnabled: true },

  { key: 'management.inventory', module: 'store_management', label: 'Inventory', description: 'Inventory records are stored in browser-local demo state.', status: 'browser_demo', defaultEnabled: true },
  { key: 'management.purchasing', module: 'store_management', label: 'Purchases and suppliers', description: 'Purchase and supplier records are browser-local demonstrations.', status: 'browser_demo', defaultEnabled: true },
  { key: 'management.recipes', module: 'store_management', label: 'Recipes and ingredients', description: 'Recipe and ingredient records are browser-local demonstrations.', status: 'browser_demo', defaultEnabled: true },
  { key: 'management.expenses', module: 'store_management', label: 'Expenses', description: 'Expense records are browser-local demonstrations.', status: 'browser_demo', defaultEnabled: true },
  { key: 'management.investments', module: 'store_management', label: 'Investments', description: 'Investment records are browser-local demonstrations.', status: 'browser_demo', defaultEnabled: true },
  { key: 'management.costing', module: 'store_management', label: 'Product costing and profitability', description: 'Cost and profitability screens use illustrative browser-local records.', status: 'browser_demo', defaultEnabled: true },
  { key: 'management.invoices', module: 'store_management', label: 'Invoice management', description: 'Invoice records and settings are browser-local demonstrations.', status: 'browser_demo', defaultEnabled: true },

  { key: 'analysis.web_traffic', module: 'store_analysis', label: 'Website traffic', description: 'Local sample and browser events only; no cross-device visitor reporting.', status: 'browser_demo', defaultEnabled: true },
  { key: 'analysis.menu_engagement', module: 'store_analysis', label: 'Menu engagement', description: 'Local sample and browser events only.', status: 'browser_demo', defaultEnabled: true },
  { key: 'analysis.order_metrics', module: 'store_analysis', label: 'Order metrics', description: 'Uses illustrative order records, not production order data.', status: 'browser_demo', defaultEnabled: true },
  { key: 'analysis.inventory_metrics', module: 'store_analysis', label: 'Inventory metrics', description: 'Uses illustrative browser-local inventory records.', status: 'browser_demo', defaultEnabled: true },
  { key: 'analysis.financial_metrics', module: 'store_analysis', label: 'Financial metrics', description: 'Uses illustrative browser-local invoice and order records.', status: 'browser_demo', defaultEnabled: true },
  { key: 'analysis.location_performance', module: 'store_analysis', label: 'Location performance', description: 'No location-level performance dataset is available.', status: 'unavailable', defaultEnabled: false },
  { key: 'analysis.campaign_attribution', module: 'store_analysis', label: 'Campaign attribution', description: 'No campaign attribution data source is connected.', status: 'unavailable', defaultEnabled: false },
  { key: 'analysis.unique_visitors', module: 'store_analysis', label: 'Cross-device unique visitors', description: 'No server-side visitor identity or analytics service is connected.', status: 'unavailable', defaultEnabled: false },

  { key: 'integrations.clerk_auth', module: 'integrations', label: 'Clerk sign-in', description: 'Managed sign-in is configured; role assignment remains separate.', status: 'live', defaultEnabled: true, locked: true },
  { key: 'integrations.whatsapp_business', module: 'integrations', label: 'WhatsApp Business API', description: 'Not connected. The current storefront uses a customer-side WhatsApp handoff.', status: 'unavailable', defaultEnabled: false },
  { key: 'integrations.payment_gateway', module: 'integrations', label: 'Payment gateway', description: 'Not connected. Online payment processing is unavailable.', status: 'unavailable', defaultEnabled: false },
  { key: 'integrations.point_of_sale', module: 'integrations', label: 'Point of sale', description: 'No point-of-sale integration is connected.', status: 'unavailable', defaultEnabled: false },
] as const satisfies readonly FeatureDefinition[];

export type FeatureKey = (typeof FEATURE_REGISTRY)[number]['key'];
export type FeatureConfig = {
  modules: Record<ModuleKey, boolean>;
  features: Record<FeatureKey, boolean>;
};

const moduleDefaults = Object.fromEntries(MODULE_REGISTRY.map(module => [module.key, true])) as Record<ModuleKey, boolean>;
const featureDefaults = Object.fromEntries(FEATURE_REGISTRY.map(feature => [feature.key, feature.defaultEnabled])) as Record<FeatureKey, boolean>;
export const DEFAULT_FEATURE_CONFIG: FeatureConfig = { modules: moduleDefaults, features: featureDefaults };

export function getEffectiveFeatures(config: FeatureConfig): Record<FeatureKey, boolean> {
  const effective = {} as Record<FeatureKey, boolean>;
  const resolve = (key: string, visiting = new Set<string>()): boolean => {
    const feature = FEATURE_REGISTRY.find(entry => entry.key === key);
    if (!feature || feature.status === 'unavailable' || !config.modules[feature.module] || !config.features[key as FeatureKey] || visiting.has(key)) return false;
    const nextVisiting = new Set(visiting).add(key);
    const dependencies = 'dependencies' in feature ? feature.dependencies : undefined;
    return !dependencies?.length || dependencies.every(dependency => resolve(dependency, nextVisiting));
  };
  for (const feature of FEATURE_REGISTRY) effective[feature.key] = resolve(feature.key);
  return effective;
}

export function validateFeatureConfig(config: FeatureConfig): string[] {
  const errors: string[] = [];
  for (const module of MODULE_REGISTRY) {
    if (typeof config.modules[module.key] !== 'boolean') errors.push(`Module "${module.key}" must be enabled or disabled.`);
    if ('locked' in module && module.locked && !config.modules[module.key]) errors.push(('lockedReason' in module && module.lockedReason) || `Module "${module.label}" is required for secure platform access.`);
  }
  for (const feature of FEATURE_REGISTRY) {
    if (typeof config.features[feature.key] !== 'boolean') errors.push(`Feature "${feature.key}" must be enabled or disabled.`);
    if ('locked' in feature && feature.locked && !config.features[feature.key]) errors.push(('lockedReason' in feature && feature.lockedReason) || `"${feature.label}" is required for secure platform access.`);
    if (feature.status === 'unavailable' && config.features[feature.key]) errors.push(`"${feature.label}" cannot be enabled because it is not available.`);
    if (config.features[feature.key]) {
      const dependencies = 'dependencies' in feature ? feature.dependencies : undefined;
      for (const dependency of dependencies || []) {
        if (!config.features[dependency as FeatureKey]) {
          const dependencyLabel = FEATURE_REGISTRY.find(entry => entry.key === dependency)?.label || dependency;
          errors.push(`"${feature.label}" requires "${dependencyLabel}" to be enabled.`);
        }
      }
    }
  }
  return errors;
}
