import { describe, expect, it } from 'vitest';
import { DEFAULT_FEATURE_CONFIG, FEATURE_REGISTRY, MODULE_REGISTRY, getEffectiveFeatures, validateFeatureConfig } from './feature-registry';

describe('platform capability registry', () => {
  it('starts implemented features on and unavailable features off', () => {
    for (const feature of FEATURE_REGISTRY) {
      expect(DEFAULT_FEATURE_CONFIG.features[feature.key as keyof typeof DEFAULT_FEATURE_CONFIG.features])
        .toBe(feature.status !== 'unavailable');
    }
  });

  it('turns off dependent features when a parent capability is disabled', () => {
    const config = structuredClone(DEFAULT_FEATURE_CONFIG);
    config.features['storefront.menu'] = false;
    config.features['storefront.product_details'] = false;
    config.features['storefront.cart'] = false;
    config.features['storefront.checkout'] = false;
    config.features['storefront.coupons'] = false;
    config.features['storefront.coupon_verification'] = false;
    config.features['storefront.whatsapp_handoff'] = false;

    const effective = getEffectiveFeatures(config);
    expect(effective['storefront.menu']).toBe(false);
    expect(effective['storefront.cart']).toBe(false);
    expect(effective['storefront.checkout']).toBe(false);
    expect(effective['storefront.coupon_verification']).toBe(false);
    expect(effective['storefront.faq']).toBe(true);
    expect(validateFeatureConfig(config)).toEqual([]);
  });

  it('rejects invalid dependencies and unavailable features', () => {
    const config = structuredClone(DEFAULT_FEATURE_CONFIG);
    config.features['storefront.menu'] = false;
    expect(validateFeatureConfig(config).some(message => message.includes('requires'))).toBe(true);
    config.features['analysis.location_performance'] = true;
    expect(validateFeatureConfig(config).some(message => message.includes('not available'))).toBe(true);
  });

  it('keeps authentication required for secure administration', () => {
    const config = structuredClone(DEFAULT_FEATURE_CONFIG);
    config.modules.integrations = false;
    expect(validateFeatureConfig(config).some(message => message.includes('required for secure platform access'))).toBe(true);
    expect(MODULE_REGISTRY.find(module => module.key === 'integrations')).toMatchObject({ locked: true });
  });

  it('blocks disabling operations screens that are required by the shared browser-local order pipeline', () => {
    const moduleOff = structuredClone(DEFAULT_FEATURE_CONFIG);
    moduleOff.modules.operations = false;
    expect(validateFeatureConfig(moduleOff).some(message => message.includes('Owner, Manager, and Kitchen workflows are separated'))).toBe(true);

    const managerOff = structuredClone(DEFAULT_FEATURE_CONFIG);
    managerOff.features['operations.manager_desk'] = false;
    expect(validateFeatureConfig(managerOff).some(message => message.includes('Manager Desk is required'))).toBe(true);

    const kitchenOff = structuredClone(DEFAULT_FEATURE_CONFIG);
    kitchenOff.features['operations.kitchen_display'] = false;
    expect(validateFeatureConfig(kitchenOff).some(message => message.includes('Kitchen Display is required'))).toBe(true);
  });
});
