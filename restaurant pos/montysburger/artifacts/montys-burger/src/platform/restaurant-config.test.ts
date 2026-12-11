import { describe, expect, it } from 'vitest';
import { getRestaurantConfig, getRestaurantFeatureDefaults, registeredRestaurantClients } from '../../clients/restaurant-registry';
import { getEffectiveFeatures, validateFeatureConfig } from './feature-registry';

describe('restaurant deployment registry', () => {
  it('validates and keeps each client configuration isolated', () => {
    const montys = getRestaurantConfig('montys');
    const juniper = getRestaurantConfig('juniper-cafe');

    expect(registeredRestaurantClients).toEqual(['montys', 'juniper-cafe', 'restaurant-template']);
    expect(montys.id).toBe('montys-burger');
    expect(juniper.id).toBe('juniper-cafe');
    expect(juniper.name).toBe('Juniper Café');
    expect(juniper.branding.primaryColor).not.toBe(montys.branding.primaryColor);
    expect(juniper.locations[0].id).not.toBe(montys.locations[0].id);
    const juniperCapabilities = getEffectiveFeatures(getRestaurantFeatureDefaults('juniper-cafe'));
    expect(() => validateFeatureConfig(getRestaurantFeatureDefaults('juniper-cafe'))).not.toThrow();
    expect(juniperCapabilities['storefront.menu']).toBe(true);
    expect(juniperCapabilities['storefront.cart']).toBe(false);
    expect(juniperCapabilities['storefront.ai_assistant']).toBe(false);
    expect(juniperCapabilities['operations.manager_desk']).toBe(false);
    expect(getRestaurantConfig('restaurant-template').contact.whatsapp).toBeUndefined();
  });

  it('rejects an unregistered client instead of falling back to another restaurant', () => {
    expect(() => getRestaurantConfig('unregistered-cafe')).toThrow(/Unknown restaurant client/);
  });
});
